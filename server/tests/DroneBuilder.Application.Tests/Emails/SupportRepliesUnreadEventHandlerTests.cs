using System.Text.Json;
using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Events.SupportEvents;
using DroneBuilder.Infrastructure.MessageBroker.Handlers.SupportHandlers;
using FluentResults;
using Microsoft.Extensions.Logging.Abstractions;
using NSubstitute;

namespace DroneBuilder.Application.Tests.Emails;

public class SupportRepliesUnreadEventHandlerTests
{
    private const string Email = "pilot@example.com";
    private static readonly DateTime Now = DateTime.UtcNow;

    private readonly ISupportRepository _supportRepository = Substitute.For<ISupportRepository>();
    private readonly IEmailSender _emailSender = Substitute.For<IEmailSender>();
    private readonly SupportConversation _conversation = new() { User = new User { Email = Email } };

    private readonly SupportMessage _question = new() { CreatedAt = Now.AddMinutes(-30) };
    private readonly SupportMessage _reply = new() { FromAdmin = true, CreatedAt = Now.AddMinutes(-20) };
    private readonly SupportMessage _laterReply = new() { FromAdmin = true, CreatedAt = Now.AddMinutes(-1) };

    public SupportRepliesUnreadEventHandlerTests()
    {
        _supportRepository.GetByIdAsync(_conversation.Id, Arg.Any<CancellationToken>()).Returns(_conversation);
        _supportRepository.GetLatestMessagesAsync(_conversation.Id, Arg.Any<int>(), Arg.Any<CancellationToken>())
            .Returns([_question, _reply, _laterReply]);
        _emailSender.SendSupportRepliesAsync(Arg.Any<string>(), Arg.Any<SupportMessage?>(),
            Arg.Any<IReadOnlyList<SupportMessage>>(), Arg.Any<CancellationToken>()).Returns(Result.Ok());
    }

    private Task HandleAsync()
        => new SupportRepliesUnreadEventHandler(_supportRepository, _emailSender,
                NullLogger<SupportRepliesUnreadEventHandler>.Instance)
            .HandleAsync(JsonSerializer.Serialize(new SupportRepliesUnreadEvent(_conversation.Id, [_reply.Id])));

    [Fact]
    public async Task Handle_ShouldSendOnlyTheRepliesOfTheEventWithTheirQuestion()
    {
        await HandleAsync();

        await _emailSender.Received(1).SendSupportRepliesAsync(Email, _question,
            Arg.Is<IReadOnlyList<SupportMessage>>(replies => replies.Single() == _reply), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task Handle_WhenReadInTheMeantime_ShouldSendNothing()
    {
        _conversation.CustomerReadAt = Now.AddMinutes(-5);

        await HandleAsync();

        await _emailSender.DidNotReceive().SendSupportRepliesAsync(Arg.Any<string>(), Arg.Any<SupportMessage?>(),
            Arg.Any<IReadOnlyList<SupportMessage>>(), Arg.Any<CancellationToken>());
    }
}
