using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Pagination;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using FluentResults;
namespace DroneBuilder.Application.Features.Warehouses.GetWarehouseItems;

public class GetWarehouseItemsQueryHandler(IWarehouseRepository warehouseRepository)
    : IQueryHandler<GetWarehouseItemsQuery, PagedResult<WarehouseItemModel>>
{
    public async Task<Result<PagedResult<WarehouseItemModel>>> ExecuteAsync(GetWarehouseItemsQuery query,
        CancellationToken cancellationToken)
    {
        PagedResult<WarehouseItem> warehouseItems = await warehouseRepository.GetWarehouseItemsAsync(
            query.Pagination,
            query.Level,
            query.Search?.Trim(),
            cancellationToken);

        var productIds = warehouseItems.Items.Select(i => i.ProductId).ToList();
        IReadOnlyDictionary<Guid, int> inOrders =
            await warehouseRepository.GetQuantitiesInOrdersAsync(productIds, cancellationToken);

        return Result.Ok(new PagedResult<WarehouseItemModel>
        {
            Items = warehouseItems.Items.Select(i => i.ToModel(inOrders.GetValueOrDefault(i.ProductId))).ToList(),
            TotalCount = warehouseItems.TotalCount,
            Page = warehouseItems.Page,
            PageSize = warehouseItems.PageSize
        });
    }
}

public record GetWarehouseItemsQuery(PaginationParams Pagination, StockLevel? Level = null, string? Search = null);
