using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Options;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Application.Features.Support.EmailUnreadReplies;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Events.SupportEvents;
using NSubstitute;

namespace DroneBuilder.Application.Tests.Features.Support;

public class EmailUnreadRepliesCommandHandlerTests
{
    private const string QueueName = "user-queue";
    private static readonly DateTime Now = DateTime.UtcNow;

    private readonly ISupportRepository _supportRepository = Substitute.For<ISupportRepository>();
    private readonly IOutboxEventService _outboxService = Substitute.For<IOutboxEventService>();
    private readonly SupportConversation _conversation = new();

    private readonly SupportMessage _question = new() { CreatedAt = Now.AddMinutes(-30) };
    private readonly SupportMessage _firstReply = new() { FromAdmin = true, CreatedAt = Now.AddMinutes(-20) };
    private readonly SupportMessage _secondReply = new() { FromAdmin = true, CreatedAt = Now.AddMinutes(-12) };

    public EmailUnreadRepliesCommandHandlerTests()
    {
        _supportRepository.GetByIdAsync(_conversation.Id, Arg.Any<CancellationToken>()).Returns(_conversation);
        _supportRepository.GetLatestMessagesAsync(_conversation.Id, Arg.Any<int>(), Arg.Any<CancellationToken>())
            .Returns([_question, _firstReply, _secondReply]);
    }

    private async Task ExecuteAsync()
    {
        var queues = new MessageQueuesConfiguration { UserQueue = new QueueConfiguration { Name = QueueName } };
        var handler = new EmailUnreadRepliesCommandHandler(_supportRepository, _outboxService, queues);
        await handler.ExecuteCommandAsync(new EmailUnreadRepliesCommand(_conversation.Id), CancellationToken.None);
    }

    private Task ReceivedEventWithAsync(params Guid[] replyIds)
        => _outboxService.Received(1).StoreEventAsync(
            Arg.Is<SupportRepliesUnreadEvent>(e =>
                e.ConversationId == _conversation.Id && e.ReplyIds.SequenceEqual(replyIds)),
            QueueName, Arg.Any<CancellationToken>());

    [Fact]
    public async Task Execute_ShouldSendAllUnreadRepliesInOneEmail()
    {
        await ExecuteAsync();

        await ReceivedEventWithAsync(_firstReply.Id, _secondReply.Id);
        Assert.Equal(_secondReply.CreatedAt, _conversation.RepliesEmailedUntil);
        await _supportRepository.Received(1).SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Execute_ShouldSkipRepliesThatWereAlreadyEmailed()
    {
        _conversation.RepliesEmailedUntil = _firstReply.CreatedAt;

        await ExecuteAsync();

        await ReceivedEventWithAsync(_secondReply.Id);
    }

    [Fact]
    public async Task Execute_WhenTheCustomerHasReadEverything_ShouldSendNothing()
    {
        _conversation.CustomerReadAt = Now;

        await ExecuteAsync();

        await _outboxService.DidNotReceive().StoreEventAsync(Arg.Any<SupportRepliesUnreadEvent>(), Arg.Any<string>(),
            Arg.Any<CancellationToken>());
        Assert.Null(_conversation.RepliesEmailedUntil);
    }
}
