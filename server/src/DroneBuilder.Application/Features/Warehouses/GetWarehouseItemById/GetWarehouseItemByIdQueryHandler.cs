using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using FluentResults;
namespace DroneBuilder.Application.Features.Warehouses.GetWarehouseItemById;

public class GetWarehouseItemByIdQueryHandler(IWarehouseRepository warehouseRepository)
    : IQueryHandler<GetWarehouseItemByIdQuery, WarehouseItemModel>
{
    public async Task<Result<WarehouseItemModel>> ExecuteAsync(GetWarehouseItemByIdQuery query,
        CancellationToken cancellationToken)
    {
        WarehouseItem? warehouseItem =
            await warehouseRepository.GetWarehouseItemByIdAsync(query.WarehouseItemId, cancellationToken);
        if (warehouseItem == null)
        {
            return Result.Fail<WarehouseItemModel>(new NotFoundError($"Warehouse item with id {query.WarehouseItemId} not found."));
        }

        IReadOnlyDictionary<Guid, int> inOrders =
            await warehouseRepository.GetQuantitiesInOrdersAsync([warehouseItem.ProductId], cancellationToken);

        return Result.Ok(warehouseItem.ToModel(inOrders.GetValueOrDefault(warehouseItem.ProductId)));
    }
}

public record GetWarehouseItemByIdQuery(Guid WarehouseItemId);
