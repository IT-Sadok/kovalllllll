using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Options;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Events.UserEvents;
using FluentResults;
using Microsoft.AspNetCore.Identity;

namespace DroneBuilder.Application.Features.Users.ForgotPassword;

public class ForgotPasswordCommandHandler(
    UserManager<User> userManager,
    IUserRepository userRepository,
    IOutboxEventService outboxService,
    MessageQueuesConfiguration queuesConfig)
    : ICommandHandler<ForgotPasswordCommand>
{
    public async Task<Result> ExecuteCommandAsync(ForgotPasswordCommand command, CancellationToken cancellationToken)
    {
        User? user = await userManager.FindByEmailAsync(command.Email);

        if (user is not null)
        {
            var @event = new PasswordResetRequestedEvent(user.Id);
            await outboxService.StoreEventAsync(@event, queuesConfig.UserQueue.Name, cancellationToken);
            await userRepository.SaveChangesAsync(cancellationToken);
        }

        // The answer is the same for an unknown email, so nobody can find out who has an account.
        return Result.Ok();
    }
}

public record ForgotPasswordCommand(string Email);
