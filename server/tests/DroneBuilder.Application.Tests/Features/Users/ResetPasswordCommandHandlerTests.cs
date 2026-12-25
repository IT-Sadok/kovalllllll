using System.Text;
using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Features.Users.ResetPassword;
using DroneBuilder.Domain.Entities;
using FluentResults;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.WebUtilities;
using NSubstitute;

namespace DroneBuilder.Application.Tests.Features.Users;

public class ResetPasswordCommandHandlerTests
{
    private const string Token = "reset-token";
    private const string NewPassword = "N3w-password";

    private readonly UserManager<User> _userManager = Substitute.For<UserManager<User>>(
        Substitute.For<IUserStore<User>>(), null, null, null, null, null, null, null, null);
    private readonly ILiveConnections _liveConnections = Substitute.For<ILiveConnections>();
    private readonly ResetPasswordCommandHandler _handler;
    private readonly User _user = new() { Id = Guid.NewGuid(), Email = "pilot@example.com" };

    public ResetPasswordCommandHandlerTests()
    {
        _userManager.FindByIdAsync(_user.Id.ToString()).Returns(_user);
        _userManager.UpdateAsync(_user).Returns(IdentityResult.Success);
        _handler = new ResetPasswordCommandHandler(_userManager, _liveConnections);
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenTokenIsValid_ShouldChangePasswordAndLetTheUserIn()
    {
        // Arrange
        _user.LockoutEnd = DateTimeOffset.UtcNow.AddMinutes(5);
        _user.AccessFailedCount = 3;
        _userManager.ResetPasswordAsync(_user, Token, NewPassword).Returns(IdentityResult.Success);

        // Act
        Result result = await ResetAsync(Encode(Token));

        // Assert
        Assert.True(result.IsSuccess);
        Assert.True(_user.EmailConfirmed);
        Assert.Null(_user.LockoutEnd);
        Assert.Equal(0, _user.AccessFailedCount);
        await _userManager.Received(1).UpdateAsync(_user);
        _liveConnections.Received(1).CloseAllForUser(_user.Id);
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenTokenIsUsedOrExpired_ShouldFailAndChangeNothing()
    {
        // Arrange
        _userManager.ResetPasswordAsync(_user, Token, NewPassword)
            .Returns(IdentityResult.Failed(new IdentityErrorDescriber().InvalidToken()));

        // Act
        Result result = await ResetAsync(Encode(Token));

        // Assert
        Assert.True(result.HasError<BadRequestError>());
        Assert.Contains("invalid or has expired", result.Errors[0].Message);
        Assert.False(_user.EmailConfirmed);
        await _userManager.DidNotReceive().UpdateAsync(Arg.Any<User>());
        _liveConnections.DidNotReceive().CloseAllForUser(Arg.Any<Guid>());
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenPasswordIsTooWeak_ShouldSayWhy()
    {
        // Arrange
        IdentityError error = new IdentityErrorDescriber().PasswordRequiresDigit();
        _userManager.ResetPasswordAsync(_user, Token, NewPassword).Returns(IdentityResult.Failed(error));

        // Act
        Result result = await ResetAsync(Encode(Token));

        // Assert
        Assert.Equal(error.Description, result.Errors[0].Message);
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenTokenIsMalformed_ShouldFail()
    {
        // Act
        Result result = await ResetAsync("not base64!");

        // Assert
        Assert.True(result.HasError<BadRequestError>());
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenUserIsUnknown_ShouldGiveTheSameAnswerAsForABadLink()
    {
        // Act
        Result result = await _handler.ExecuteCommandAsync(
            new ResetPasswordCommand(Guid.NewGuid(), Encode(Token), NewPassword), CancellationToken.None);

        // Assert
        Assert.True(result.HasError<BadRequestError>());
        Assert.Contains("invalid or has expired", result.Errors[0].Message);
    }

    private Task<Result> ResetAsync(string token)
        => _handler.ExecuteCommandAsync(new ResetPasswordCommand(_user.Id, token, NewPassword), CancellationToken.None);

    private static string Encode(string token) => WebEncoders.Base64UrlEncode(Encoding.UTF8.GetBytes(token));
}
