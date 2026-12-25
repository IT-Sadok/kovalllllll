using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Infrastructure.Options;
using FluentResults;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;
using Microsoft.IdentityModel.Tokens;

namespace DroneBuilder.Infrastructure.Services;

public class JwtService(
    IOptions<JwtOptions> jwtOptions,
    UserManager<User> userManager,
    IUserRepository userRepository)
    : IJwtService
{
    private const string SecurityStampClaim = "security_stamp";

    private readonly JwtOptions _jwtOptions = jwtOptions.Value;

    public async Task<Result<string>> GenerateJwtTokenAsync(string userId)
    {
        User? user = await userManager.FindByIdAsync(userId);
        if (user == null)
        {
            return Result.Fail<string>(new NotFoundError($"User with id {userId} not found."));
        }

        IList<string> roles = await userManager.GetRolesAsync(user);

        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, user.Id.ToString()),
            new(JwtRegisteredClaimNames.Sub, user.Id.ToString()),
            new(JwtRegisteredClaimNames.Email, user.Email ?? ""),
            new(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString()),
            new(SecurityStampClaim, await userManager.GetSecurityStampAsync(user))
        };

        claims.AddRange(roles.Select(role => new Claim(ClaimTypes.Role, role)));

        var key = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(_jwtOptions.Key));
        var creds = new SigningCredentials(key, SecurityAlgorithms.HmacSha256);

        var token = new JwtSecurityToken(
            issuer: _jwtOptions.Issuer,
            audience: _jwtOptions.Audience,
            claims: claims,
            expires: DateTime.UtcNow.AddMinutes(_jwtOptions.ExpiryMinutes),
            signingCredentials: creds);

        return Result.Ok(new JwtSecurityTokenHandler().WriteToken(token));
    }

    // Identity replaces the security stamp when the password changes, which ends every session issued before that.
    public async Task<bool> IsSessionActiveAsync(ClaimsPrincipal principal,
        CancellationToken cancellationToken = default)
    {
        string? tokenStamp = principal.FindFirstValue(SecurityStampClaim);
        if (tokenStamp is null || !Guid.TryParse(principal.FindFirstValue(ClaimTypes.NameIdentifier), out Guid userId))
        {
            return false;
        }

        string? currentStamp = await userRepository.GetSecurityStampAsync(userId, cancellationToken);

        return tokenStamp == currentStamp;
    }
}
