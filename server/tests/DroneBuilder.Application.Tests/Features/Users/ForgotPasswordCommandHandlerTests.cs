using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Options;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Application.Features.Users.ForgotPassword;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Events.UserEvents;
using FluentResults;
using Microsoft.AspNetCore.Identity;
using NSubstitute;

namespace DroneBuilder.Application.Tests.Features.Users;

public class ForgotPasswordCommandHandlerTests
{
    private const string Email = "pilot@example.com";
    private const string QueueName = "user-queue";

    private readonly UserManager<User> _userManager = Substitute.For<UserManager<User>>(
        Substitute.For<IUserStore<User>>(), null, null, null, null, null, null, null, null);
    private readonly IUserRepository _userRepository = Substitute.For<IUserRepository>();
    private readonly IOutboxEventService _outbox = Substitute.For<IOutboxEventService>();
    private readonly ForgotPasswordCommandHandler _handler;

    public ForgotPasswordCommandHandlerTests()
    {
        var queues = new MessageQueuesConfiguration { UserQueue = new QueueConfiguration { Name = QueueName } };
        _handler = new ForgotPasswordCommandHandler(_userManager, _userRepository, _outbox, queues);
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenAccountExists_ShouldQueueTheEmailBeforeSaving()
    {
        // Arrange
        var user = new User { Id = Guid.NewGuid(), Email = Email };
        _userManager.FindByEmailAsync(Email).Returns(user);

        // Act
        Result result = await _handler.ExecuteCommandAsync(new ForgotPasswordCommand(Email), CancellationToken.None);

        // Assert
        Assert.True(result.IsSuccess);
        Received.InOrder(() =>
        {
            _outbox.StoreEventAsync(Arg.Is<PasswordResetRequestedEvent>(e => e.UserId == user.Id), QueueName,
                Arg.Any<CancellationToken>());
            _userRepository.SaveChangesAsync(Arg.Any<CancellationToken>());
        });
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenAccountDoesNotExist_ShouldGiveTheSameAnswerWithoutAnEmail()
    {
        // Arrange
        _userManager.FindByEmailAsync(Email).Returns((User?)null);

        // Act
        Result result = await _handler.ExecuteCommandAsync(new ForgotPasswordCommand(Email), CancellationToken.None);

        // Assert
        Assert.True(result.IsSuccess);
        await _outbox.DidNotReceive().StoreEventAsync(Arg.Any<PasswordResetRequestedEvent>(), Arg.Any<string>(),
            Arg.Any<CancellationToken>());
    }
}
