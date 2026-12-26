using DroneBuilder.API.Common.Authorization;
using DroneBuilder.API.Common.Extensions;
using DroneBuilder.API.Common.Routes;
using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Pagination;
using DroneBuilder.Application.Features.Warehouses;
using DroneBuilder.Application.Features.Warehouses.ChangeStock;
using DroneBuilder.Application.Features.Warehouses.GetStockChanges;
using DroneBuilder.Application.Features.Warehouses.GetStockCounts;
using DroneBuilder.Application.Features.Warehouses.GetWarehouse;
using DroneBuilder.Application.Features.Warehouses.GetWarehouseItemById;
using DroneBuilder.Application.Features.Warehouses.GetWarehouseItems;
using FluentResults;
using Microsoft.AspNetCore.Mvc;

namespace DroneBuilder.API.Features;

public static class WarehouseEndpointExtensions
{
    public static IEndpointRouteBuilder MapWarehouseEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet(ApiRoutes.Warehouses.Get,
                async (IMediator mediator, CancellationToken cancellationToken) =>
                {
                    Result<WarehouseModel> result = await mediator.ExecuteQueryAsync<GetWarehouseQuery, WarehouseModel>(
                        new GetWarehouseQuery(),
                        cancellationToken);
                    return result.ToHttpResult();
                })
            .WithTags("Warehouse")
            .RequireAuthorization(PolicyNames.Admin);

        app.MapGet(ApiRoutes.Warehouses.GetItemById,
                async (IMediator mediator, Guid itemId, CancellationToken cancellationToken) =>
                {
                    Result<WarehouseItemModel> result = await mediator.ExecuteQueryAsync<GetWarehouseItemByIdQuery, WarehouseItemModel>(
                        new GetWarehouseItemByIdQuery(itemId),
                        cancellationToken);
                    return result.ToHttpResult();
                })
            .WithTags("Warehouse")
            .RequireAuthorization(PolicyNames.Admin);

        app.MapGet(ApiRoutes.Warehouses.GetItemChanges,
                async (Guid itemId, [AsParameters] PaginationParams pagination, IMediator mediator,
                    CancellationToken cancellationToken) =>
                {
                    Result<PagedResult<StockChangeModel>> result =
                        await mediator.ExecuteQueryAsync<GetStockChangesQuery, PagedResult<StockChangeModel>>(
                            new GetStockChangesQuery(itemId, pagination),
                            cancellationToken);
                    return result.ToHttpResult();
                })
            .WithTags("Warehouse")
            .RequireAuthorization(PolicyNames.Admin);

        app.MapGet(ApiRoutes.Warehouses.GetCounts,
                async (IMediator mediator, CancellationToken cancellationToken) =>
                {
                    Result<StockCountsModel> result =
                        await mediator.ExecuteQueryAsync<GetStockCountsQuery, StockCountsModel>(
                            new GetStockCountsQuery(),
                            cancellationToken);
                    return result.ToHttpResult();
                })
            .WithTags("Warehouse")
            .RequireAuthorization(PolicyNames.Admin);

        app.MapPost(ApiRoutes.Warehouses.ChangeStock,
                async (IMediator mediator, [FromBody] ChangeStockCommand command, CancellationToken cancellationToken) =>
                {
                    Result result = await mediator.ExecuteCommandAsync(command, cancellationToken);
                    return result.ToHttpResult();
                })
            .WithTags("Warehouse")
            .RequireAuthorization(PolicyNames.Admin);

        app.MapGet(ApiRoutes.Warehouses.GetAllItems,
                async ([AsParameters] PaginationParams pagination, StockLevel? level, string? search, IMediator mediator,
                    CancellationToken cancellationToken) =>
                {
                    Result<PagedResult<WarehouseItemModel>> result =
                        await mediator.ExecuteQueryAsync<GetWarehouseItemsQuery, PagedResult<WarehouseItemModel>>(
                            new GetWarehouseItemsQuery(pagination, level, search),
                            cancellationToken);
                    return result.ToHttpResult();
                })
            .WithTags("Warehouse")
            .RequireAuthorization(PolicyNames.Admin);

        return app;
    }
}
