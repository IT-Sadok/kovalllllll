using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Pagination;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using FluentResults;

namespace DroneBuilder.Application.Features.Warehouses.GetStockChanges;

public class GetStockChangesQueryHandler(IWarehouseRepository warehouseRepository)
    : IQueryHandler<GetStockChangesQuery, PagedResult<StockChangeModel>>
{
    public async Task<Result<PagedResult<StockChangeModel>>> ExecuteAsync(GetStockChangesQuery query,
        CancellationToken cancellationToken)
    {
        PagedResult<StockChange> changes = await warehouseRepository.GetStockChangesAsync(
            query.WarehouseItemId, query.Pagination, cancellationToken);

        return Result.Ok(new PagedResult<StockChangeModel>
        {
            Items = changes.Items.Select(change => change.ToModel()).ToList(),
            TotalCount = changes.TotalCount,
            Page = changes.Page,
            PageSize = changes.PageSize
        });
    }
}

public record GetStockChangesQuery(Guid WarehouseItemId, PaginationParams Pagination);
