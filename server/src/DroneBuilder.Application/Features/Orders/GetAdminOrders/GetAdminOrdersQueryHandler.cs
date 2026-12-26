using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Pagination;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using FluentResults;
namespace DroneBuilder.Application.Features.Orders.GetAdminOrders;

public class GetAdminOrdersQueryHandler(IOrderRepository orderRepository)
    : IQueryHandler<GetAdminOrdersQuery, PagedResult<OrderModel>>
{
    public async Task<Result<PagedResult<OrderModel>>> ExecuteAsync(GetAdminOrdersQuery query, CancellationToken cancellationToken)
    {
        // Paid orders wait to be sent, so the one that waits longest comes first.
        bool oldestFirst = query.Status == Status.Paid;
        var filter = new OrderFilter(query.Status, query.UserId, query.Search?.Trim(), oldestFirst);

        PagedResult<Order> orders =
            await orderRepository.GetPagedOrdersAsync(query.Pagination, filter, cancellationToken);

        return Result.Ok(new PagedResult<OrderModel>
        {
            Items = orders.Items.Select(o => o.ToModel()).ToList(),
            TotalCount = orders.TotalCount,
            Page = orders.Page,
            PageSize = orders.PageSize
        });
    }
}

public record GetAdminOrdersQuery(PaginationParams Pagination, Status? Status, Guid? UserId, string? Search = null);
