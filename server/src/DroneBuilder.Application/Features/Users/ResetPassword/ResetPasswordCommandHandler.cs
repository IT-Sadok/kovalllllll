using System.Text;
using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Domain.Entities;
using FluentResults;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.WebUtilities;

namespace DroneBuilder.Application.Features.Users.ResetPassword;

public class ResetPasswordCommandHandler(UserManager<User> userManager, ILiveConnections liveConnections)
    : ICommandHandler<ResetPasswordCommand>
{
    private const string InvalidLinkMessage = "This link is invalid or has expired. Request a new one.";

    public async Task<Result> ExecuteCommandAsync(ResetPasswordCommand command, CancellationToken cancellationToken)
    {
        User? user = await userManager.FindByIdAsync(command.UserId.ToString());
        if (user is null)
        {
            return Result.Fail(new BadRequestError(InvalidLinkMessage));
        }

        string token;
        try
        {
            token = Encoding.UTF8.GetString(WebEncoders.Base64UrlDecode(command.Token));
        }
        catch (FormatException)
        {
            return Result.Fail(new BadRequestError(InvalidLinkMessage));
        }

        IdentityResult resetResult = await userManager.ResetPasswordAsync(user, token, command.Password);
        if (!resetResult.Succeeded)
        {
            bool isInvalidToken = resetResult.Errors.Any(e => e.Code == nameof(IdentityErrorDescriber.InvalidToken));
            string message = isInvalidToken
                ? InvalidLinkMessage
                : string.Join(" ", resetResult.Errors.Select(e => e.Description));

            return Result.Fail(new BadRequestError(message));
        }

        // Old sessions fail on their next request, but an open support chat would keep receiving messages.
        liveConnections.CloseAllForUser(user.Id);

        // The link came by email, so it also proves the address. Without this, an unconfirmed account stays locked out.
        user.EmailConfirmed = true;
        user.LockoutEnd = null;
        user.AccessFailedCount = 0;

        IdentityResult updateResult = await userManager.UpdateAsync(user);
        if (!updateResult.Succeeded)
        {
            return Result.Fail(new BadRequestError(string.Join(" ", updateResult.Errors.Select(e => e.Description))));
        }

        return Result.Ok();
    }
}

public record ResetPasswordCommand(Guid UserId, string Token, string Password);
