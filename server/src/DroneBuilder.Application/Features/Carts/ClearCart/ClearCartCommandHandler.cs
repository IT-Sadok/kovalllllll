using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Contexts;
using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Options;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Events.CartEvents;
using FluentResults;
namespace DroneBuilder.Application.Features.Carts.ClearCart;

public class ClearCartCommandHandler(
    ICartRepository cartRepository,
    IOutboxEventService outboxService,
    MessageQueuesConfiguration queuesConfig,
    IUserContext userContext)
    : ICommandHandler<ClearCartCommand>
{
    public async Task<Result> ExecuteCommandAsync(ClearCartCommand command, CancellationToken cancellationToken)
    {
        Cart? cart = await cartRepository.GetCartByUserIdAsync(userContext.UserId, cancellationToken);

        if (cart == null)
        {
            return Result.Fail(new NotFoundError($"Cart for user ID {userContext.UserId} not found."));
        }

        await cartRepository.ClearCartAsync(cart.Id, cancellationToken);

        var @event = new ClearedCartEvent(userContext.UserId);
        await outboxService.StoreEventAsync(@event, queuesConfig.CartQueue.Name, cancellationToken);

        await cartRepository.SaveChangesAsync(cancellationToken);

        return Result.Ok();
    }
}

public record ClearCartCommand();
