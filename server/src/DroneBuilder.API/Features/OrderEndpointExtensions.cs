using DroneBuilder.API.Common.Authorization;
using DroneBuilder.API.Common.Extensions;
using DroneBuilder.API.Common.Routes;
using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Pagination;
using DroneBuilder.Application.Features.Orders;
using DroneBuilder.Application.Features.Orders.CancelOrder;
using DroneBuilder.Application.Features.Orders.CreateOrder;
using DroneBuilder.Application.Features.Orders.GetAdminOrders;
using DroneBuilder.Application.Features.Orders.GetOrderCounts;
using DroneBuilder.Application.Features.Orders.GetOrders;
using DroneBuilder.Application.Features.Orders.StartOrderPayment;
using DroneBuilder.Application.Features.Orders.UpdateOrderStatus;
using DroneBuilder.Application.Features.Orders.UpdateOrderTracking;
using DroneBuilder.Domain.Entities;
using FluentResults;
using Microsoft.AspNetCore.Mvc;

namespace DroneBuilder.API.Features;

public static class OrderEndpointExtensions
{
    public static IEndpointRouteBuilder MapOrderEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapPost(ApiRoutes.Orders.CreateOrder,
                async (IMediator mediator, ShippingDetailsModel shippingDetails,
                    CancellationToken cancellationToken) =>
                {
                    Result<OrderModel> result = await mediator.ExecuteCommandAsync<CreateOrderCommand, OrderModel>(
                        new CreateOrderCommand(shippingDetails),
                        cancellationToken);
                    return result.ToHttpResult();
                }).WithTags("Orders")
            .RequireAuthorization();

        app.MapGet(ApiRoutes.Orders.GetAllOrders,
                async ([AsParameters] PaginationParams pagination, IMediator mediator, CancellationToken cancellationToken) =>
                {
                    Result<PagedResult<OrderModel>> result = await mediator.ExecuteQueryAsync<GetOrdersQuery, PagedResult<OrderModel>>(
                        new GetOrdersQuery(pagination),
                        cancellationToken);
                    return result.ToHttpResult();
                }).WithTags("Orders")
            .RequireAuthorization();

        app.MapPost(ApiRoutes.Orders.StartPayment,
                async (IMediator mediator, Guid orderId, CancellationToken cancellationToken) =>
                {
                    Result<PaymentSessionModel> result =
                        await mediator.ExecuteCommandAsync<StartOrderPaymentCommand, PaymentSessionModel>(
                            new StartOrderPaymentCommand(orderId),
                            cancellationToken);
                    return result.ToHttpResult();
                }).WithTags("Orders")
            .RequireAuthorization();

        app.MapPatch(ApiRoutes.Orders.CancelOrder,
                async (IMediator mediator, Guid orderId, CancellationToken cancellationToken) =>
                {
                    Result result = await mediator.ExecuteCommandAsync(new CancelOrderCommand(orderId), cancellationToken);
                    return result.ToHttpResult();
                }).WithTags("Orders")
            .RequireAuthorization();

        app.MapGet(ApiRoutes.Orders.GetAllAdminOrders,
                async ([AsParameters] PaginationParams pagination, Status? status, Guid? userId, string? search, IMediator mediator, CancellationToken cancellationToken) =>
                {
                    Result<PagedResult<OrderModel>> result = await mediator.ExecuteQueryAsync<GetAdminOrdersQuery, PagedResult<OrderModel>>(
                        new GetAdminOrdersQuery(pagination, status, userId, search),
                        cancellationToken);
                    return result.ToHttpResult();
                }).WithTags("Orders")
            .RequireAuthorization(PolicyNames.Admin);

        app.MapGet(ApiRoutes.Orders.GetCounts,
                async (IMediator mediator, CancellationToken cancellationToken) =>
                {
                    Result<OrderCountsModel> result = await mediator.ExecuteQueryAsync<GetOrderCountsQuery, OrderCountsModel>(
                        new GetOrderCountsQuery(),
                        cancellationToken);
                    return result.ToHttpResult();
                }).WithTags("Orders")
            .RequireAuthorization(PolicyNames.Admin);

        app.MapPatch(ApiRoutes.Orders.UpdateStatus,
                async (IMediator mediator, Guid orderId, [FromBody] UpdateOrderStatusModel model, CancellationToken cancellationToken) =>
                {
                    Result result = await mediator.ExecuteCommandAsync(
                        new UpdateOrderStatusCommand(orderId, model.Status, model.Tracking), cancellationToken);
                    return result.ToHttpResult();
                }).WithTags("Orders")
            .RequireAuthorization(PolicyNames.Admin);

        app.MapPatch(ApiRoutes.Orders.UpdateTracking,
                async (IMediator mediator, Guid orderId, [FromBody] TrackingModel tracking, CancellationToken cancellationToken) =>
                {
                    Result result = await mediator.ExecuteCommandAsync(
                        new UpdateOrderTrackingCommand(orderId, tracking), cancellationToken);
                    return result.ToHttpResult();
                }).WithTags("Orders")
            .RequireAuthorization(PolicyNames.Admin);

        return app;
    }
}
