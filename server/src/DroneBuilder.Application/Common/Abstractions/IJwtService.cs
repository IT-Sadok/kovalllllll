using System.Security.Claims;
using FluentResults;

namespace DroneBuilder.Application.Common.Abstractions;

public interface IJwtService
{
    Task<Result<string>> GenerateJwtTokenAsync(string userId);
    Task<bool> IsSessionActiveAsync(ClaimsPrincipal principal, CancellationToken cancellationToken = default);
}
