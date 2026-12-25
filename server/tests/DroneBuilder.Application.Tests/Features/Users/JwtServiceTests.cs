using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Infrastructure.Options;
using DroneBuilder.Infrastructure.Services;
using FluentResults;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;
using NSubstitute;

namespace DroneBuilder.Application.Tests.Features.Users;

public class JwtServiceTests
{
    private readonly UserManager<User> _userManager = Substitute.For<UserManager<User>>(
        Substitute.For<IUserStore<User>>(), null, null, null, null, null, null, null, null);
    private readonly IUserRepository _userRepository = Substitute.For<IUserRepository>();
    private readonly JwtService _service;
    private readonly User _user = new() { Id = Guid.NewGuid(), Email = "pilot@example.com" };

    public JwtServiceTests()
    {
        var options = new JwtOptions { Issuer = "test", Audience = "test", Key = new string('k', 64) };
        _userManager.FindByIdAsync(_user.Id.ToString()).Returns(_user);
        _userManager.GetRolesAsync(_user).Returns([]);
        _userManager.GetSecurityStampAsync(_user).Returns("stamp-at-sign-in");

        _service = new JwtService(Options.Create(options), _userManager, _userRepository);
    }

    [Fact]
    public async Task IsSessionActiveAsync_WhenPasswordHasNotChanged_ShouldBeTrue()
    {
        ClaimsPrincipal session = await SignInAsync();
        SetCurrentStamp("stamp-at-sign-in");

        Assert.True(await _service.IsSessionActiveAsync(session));
    }

    [Fact]
    public async Task IsSessionActiveAsync_WhenPasswordChangedAfterSignIn_ShouldBeFalse()
    {
        ClaimsPrincipal session = await SignInAsync();
        SetCurrentStamp("stamp-after-reset");

        Assert.False(await _service.IsSessionActiveAsync(session));
    }

    [Fact]
    public async Task IsSessionActiveAsync_WhenAccountIsGone_ShouldBeFalse()
    {
        ClaimsPrincipal session = await SignInAsync();
        SetCurrentStamp(null);

        Assert.False(await _service.IsSessionActiveAsync(session));
    }

    [Fact]
    public async Task IsSessionActiveAsync_WhenTokenHasNoStamp_ShouldBeFalse()
    {
        var identity = new ClaimsIdentity([new Claim(ClaimTypes.NameIdentifier, _user.Id.ToString())]);

        Assert.False(await _service.IsSessionActiveAsync(new ClaimsPrincipal(identity)));
    }

    private async Task<ClaimsPrincipal> SignInAsync()
    {
        Result<string> token = await _service.GenerateJwtTokenAsync(_user.Id.ToString());
        JwtSecurityToken jwt = new JwtSecurityTokenHandler().ReadJwtToken(token.Value);

        return new ClaimsPrincipal(new ClaimsIdentity(jwt.Claims));
    }

    private void SetCurrentStamp(string? stamp)
        => _userRepository.GetSecurityStampAsync(_user.Id, Arg.Any<CancellationToken>()).Returns(stamp);
}
