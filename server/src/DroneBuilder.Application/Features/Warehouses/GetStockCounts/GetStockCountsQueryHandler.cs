using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Repositories;
using FluentResults;

namespace DroneBuilder.Application.Features.Warehouses.GetStockCounts;

public class GetStockCountsQueryHandler(IWarehouseRepository warehouseRepository)
    : IQueryHandler<GetStockCountsQuery, StockCountsModel>
{
    public async Task<Result<StockCountsModel>> ExecuteAsync(GetStockCountsQuery query, CancellationToken cancellationToken)
    {
        int outOfStock = await warehouseRepository.CountItemsAsync(StockLevel.Out, cancellationToken);
        int low = await warehouseRepository.CountItemsAsync(StockLevel.Low, cancellationToken);

        return Result.Ok(new StockCountsModel(outOfStock, low));
    }
}

public record GetStockCountsQuery;
