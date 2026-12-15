using System.Security.Claims;
using DroneBuilder.Domain.Constants;
using Microsoft.AspNetCore.Http;

namespace DroneBuilder.Application.Common.Contexts;

public class UserContext(IHttpContextAccessor contextAccessor) : IUserContext
{
    public Guid UserId
    {
        get
        {
            Claim? userIdClaim = contextAccessor.HttpContext?.User
                .FindFirst(ClaimTypes.NameIdentifier);

            return userIdClaim?.Value == null
                ? throw new UnauthorizedAccessException("User is not authenticated or NameIdentifier claim missing")
                : Guid.Parse(userIdClaim.Value);
        }
    }

    public string UserEmail
        => contextAccessor.HttpContext?.User.FindFirst(ClaimTypes.Email)?.Value ?? string.Empty;

    public bool IsAdmin => contextAccessor.HttpContext?.User.IsInRole(RoleNames.Admin) ?? false;
}
