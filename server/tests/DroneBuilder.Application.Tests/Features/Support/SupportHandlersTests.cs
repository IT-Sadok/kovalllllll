using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Contexts;
using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Application.Features.Support;
using DroneBuilder.Application.Features.Support.CloseSupportConversation;
using DroneBuilder.Application.Features.Support.GetMySupportChat;
using DroneBuilder.Application.Features.Support.GetSupportConversation;
using DroneBuilder.Application.Features.Support.MarkMySupportChatRead;
using DroneBuilder.Application.Features.Support.ReplyToSupportConversation;
using DroneBuilder.Application.Features.Support.SendSupportMessage;
using DroneBuilder.Domain.Entities;
using FluentResults;
using NSubstitute;

namespace DroneBuilder.Application.Tests.Features.Support;

public class SupportHandlersTests
{
    private static readonly Guid UserId = Guid.NewGuid();

    private readonly ISupportRepository _supportRepository = Substitute.For<ISupportRepository>();
    private readonly IProductRepository _productRepository = Substitute.For<IProductRepository>();
    private readonly ISupportNotifier _notifier = Substitute.For<ISupportNotifier>();
    private readonly IUserContext _userContext = Substitute.For<IUserContext>();

    private readonly SupportConversation _conversation = new()
    {
        UserId = UserId,
        User = new User { Email = "pilot@example.com" },
        IsClosed = true,
        LastMessageAt = DateTime.UtcNow.AddDays(-1)
    };

    public SupportHandlersTests()
    {
        _userContext.UserId.Returns(UserId);
        _userContext.UserEmail.Returns("pilot@example.com");
    }

    private void ReturnConversation()
    {
        _supportRepository.GetByUserIdAsync(UserId, Arg.Any<CancellationToken>()).Returns(_conversation);
        _supportRepository.GetByIdAsync(_conversation.Id, Arg.Any<CancellationToken>()).Returns(_conversation);
    }

    private void ReturnMessages(params SupportMessage[] messages)
        => _supportRepository.GetLatestMessagesAsync(_conversation.Id, Arg.Any<int>(), Arg.Any<CancellationToken>())
            .Returns(messages);

    private Task<Result<SupportMessageModel>> SendAsync(string text, Guid? productId = null)
        => new SendSupportMessageCommandHandler(_supportRepository, _productRepository, _notifier, _userContext)
            .ExecuteCommandAsync(new SendSupportMessageCommand(new SendSupportMessageModel(text, productId)),
                CancellationToken.None);

    private Task<Result<SupportMessageModel>> ReplyAsync(Guid conversationId)
        => new ReplyToSupportConversationCommandHandler(_supportRepository, _notifier).ExecuteCommandAsync(
            new ReplyToSupportConversationCommand(conversationId, new ReplySupportMessageModel(" Yes, it fits ")),
            CancellationToken.None);

    [Fact]
    public async Task SendSupportMessage_WhenFirstMessage_ShouldStartConversationAndNotify()
    {
        // Arrange
        var product = new Product { Name = "Motor" };
        _productRepository.GetProductByIdAsync(product.Id, Arg.Any<CancellationToken>()).Returns(product);

        // Act
        Result<SupportMessageModel> result = await SendAsync("  Will it fit?  ", product.Id);

        // Assert
        Assert.Equal((false, "Will it fit?", product.Id, "Motor"),
            (result.Value.FromAdmin, result.Value.Text, result.Value.ProductId, result.Value.ProductName));
        await _supportRepository.Received(1).AddConversationAsync(
            Arg.Is<SupportConversation>(c => c.UserId == UserId), Arg.Any<CancellationToken>());
        await _notifier.Received(1).MessageSentAsync(Arg.Is<SupportConversation>(c => c.UserId == UserId),
            Arg.Is<SupportMessage>(m => m.Id == result.Value.Id), "pilot@example.com", Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task SendSupportMessage_WhenConversationIsClosed_ShouldReopenIt()
    {
        // Arrange
        ReturnConversation();

        // Act
        Result<SupportMessageModel> result = await SendAsync("One more question");

        // Assert
        Assert.False(_conversation.IsClosed);
        Assert.Equal(result.Value.CreatedAt, _conversation.LastMessageAt);
        await _supportRepository.DidNotReceive()
            .AddConversationAsync(Arg.Any<SupportConversation>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task SendSupportMessage_WhenProductIsUnknown_ShouldReturnNotFound()
    {
        // Act
        Result<SupportMessageModel> result = await SendAsync("Hi", Guid.NewGuid());

        // Assert
        Assert.IsType<NotFoundError>(result.Errors.Single());
        await _supportRepository.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Theory]
    [InlineData(0, false)]
    [InlineData(2000, true)]
    [InlineData(2001, false)]
    public void SendSupportMessageValidator_ShouldCheckLength(int length, bool expected)
    {
        var command = new SendSupportMessageCommand(new SendSupportMessageModel(new string('a', length), null));

        Assert.Equal(expected, new SendSupportMessageCommandValidator().Validate(command).IsValid);
    }

    [Fact]
    public async Task ReplyToSupportConversation_ShouldAddAdminMessageAndNotify()
    {
        // Arrange
        ReturnConversation();

        // Act
        Result<SupportMessageModel> result = await ReplyAsync(_conversation.Id);

        // Assert
        Assert.Equal((true, "Yes, it fits"), (result.Value.FromAdmin, result.Value.Text));
        Assert.False(_conversation.IsClosed);
        await _notifier.Received(1).MessageSentAsync(_conversation, Arg.Is<SupportMessage>(m => m.FromAdmin),
            "pilot@example.com", Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task ReplyToSupportConversation_WhenUnknown_ShouldReturnNotFound()
    {
        // Act
        Result<SupportMessageModel> result = await ReplyAsync(Guid.NewGuid());

        // Assert
        Assert.IsType<NotFoundError>(result.Errors.Single());
    }

    [Fact]
    public async Task GetSupportChat_ShouldCountOnlyUnreadMessagesFromTheOtherSide()
    {
        // Arrange
        DateTime now = DateTime.UtcNow;
        _conversation.CustomerReadAt = now.AddMinutes(-5);
        _conversation.AdminReadAt = now.AddMinutes(-3);
        ReturnConversation();
        ReturnMessages(
            new SupportMessage { FromAdmin = true, CreatedAt = now.AddMinutes(-10) },
            new SupportMessage { FromAdmin = true, CreatedAt = now.AddMinutes(-4) },
            new SupportMessage { FromAdmin = false, CreatedAt = now.AddMinutes(-2) },
            new SupportMessage { FromAdmin = false, CreatedAt = now.AddMinutes(-1) });

        // Act
        Result<SupportChatModel> customer = await new GetMySupportChatQueryHandler(_supportRepository, _userContext)
            .ExecuteAsync(new GetMySupportChatQuery(), CancellationToken.None);
        Result<SupportChatModel> admin = await new GetSupportConversationQueryHandler(_supportRepository)
            .ExecuteAsync(new GetSupportConversationQuery(_conversation.Id), CancellationToken.None);

        // Assert
        Assert.Equal((1, 2), (customer.Value.UnreadCount, admin.Value.UnreadCount));
        Assert.Equal(4, customer.Value.Messages.Count);
    }

    [Fact]
    public async Task GetMySupportChat_WhenNothingWasSent_ShouldReturnEmptyChat()
    {
        // Act
        Result<SupportChatModel> result = await new GetMySupportChatQueryHandler(_supportRepository, _userContext)
            .ExecuteAsync(new GetMySupportChatQuery(), CancellationToken.None);

        // Assert
        Assert.Empty(result.Value.Messages);
        Assert.False(result.Value.IsClosed);
    }

    [Fact]
    public async Task MarkMySupportChatRead_ShouldSetOnlyCustomerReadTime()
    {
        // Arrange
        ReturnConversation();

        // Act
        await new MarkMySupportChatReadCommandHandler(_supportRepository, _notifier, _userContext)
            .ExecuteCommandAsync(new MarkMySupportChatReadCommand(), CancellationToken.None);

        // Assert
        Assert.NotNull(_conversation.CustomerReadAt);
        Assert.Null(_conversation.AdminReadAt);
        await _notifier.Received(1).ConversationChangedAsync(_conversation, Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task CloseSupportConversation_ShouldCloseAndMarkAsRead()
    {
        // Arrange
        _conversation.IsClosed = false;
        ReturnConversation();

        // Act
        Result result = await new CloseSupportConversationCommandHandler(_supportRepository, _notifier)
            .ExecuteCommandAsync(new CloseSupportConversationCommand(_conversation.Id), CancellationToken.None);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.True(_conversation.IsClosed);
        Assert.NotNull(_conversation.AdminReadAt);
    }
}
