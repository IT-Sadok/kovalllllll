using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Contexts;
using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Options;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Events.WarehouseEvents;
using FluentResults;

namespace DroneBuilder.Application.Features.Warehouses.ChangeStock;

public class ChangeStockCommandHandler(
    IWarehouseRepository warehouseRepository,
    IOutboxEventService outboxService,
    MessageQueuesConfiguration queuesConfig,
    IUserContext userContext)
    : ICommandHandler<ChangeStockCommand>
{
    public async Task<Result> ExecuteCommandAsync(ChangeStockCommand command, CancellationToken cancellationToken)
    {
        ICollection<WarehouseItem> items =
            await warehouseRepository.GetTrackedWarehouseItemsByIdsAsync(command.WarehouseItemIds, cancellationToken);

        if (items.Count != command.WarehouseItemIds.Count)
        {
            return Result.Fail(new NotFoundError("Some of the products are no longer in stock records."));
        }

        WarehouseItem? shortItem = items.FirstOrDefault(item => item.Quantity + command.Change < 0);
        if (shortItem is not null)
        {
            return Result.Fail(new BadRequestError(
                $"Only {shortItem.Quantity} pcs of {shortItem.Product?.Name} are free. The rest are in orders."));
        }

        foreach (WarehouseItem item in items)
        {
            item.ChangeByAdmin(command.Change, command.Reason, userContext.UserId);
            await StoreEventAsync(item, command.Change, cancellationToken);
        }

        await warehouseRepository.SaveChangesAsync(cancellationToken);

        return Result.Ok();
    }

    private async Task StoreEventAsync(WarehouseItem item, int change, CancellationToken cancellationToken)
    {
        string queueName = queuesConfig.WarehouseQueue.Name;

        if (change > 0)
        {
            await outboxService.StoreEventAsync(
                new AddedQuantityToWarehouseItemEvent(item.Id, change), queueName, cancellationToken);
        }
        else
        {
            await outboxService.StoreEventAsync(
                new RemovedQuantityFromWarehouseItemEvent(item.Id, -change), queueName, cancellationToken);
        }
    }
}

/// <param name="Change">
/// Parts added to each item, or taken from it when negative. It is a difference and not a new total,
/// so an order placed while the admin was typing is not overwritten.
/// </param>
public record ChangeStockCommand(IReadOnlyList<Guid> WarehouseItemIds, int Change, StockChangeReason Reason);
