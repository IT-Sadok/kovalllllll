using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using FluentResults;

namespace DroneBuilder.Application.Features.Orders.GetOrderCounts;

public class GetOrderCountsQueryHandler(IOrderRepository orderRepository)
    : IQueryHandler<GetOrderCountsQuery, OrderCountsModel>
{
    public async Task<Result<OrderCountsModel>> ExecuteAsync(GetOrderCountsQuery query, CancellationToken cancellationToken)
    {
        IReadOnlyDictionary<Status, int> counts = await orderRepository.CountByStatusAsync(cancellationToken);

        return Result.Ok(new OrderCountsModel(
            counts.GetValueOrDefault(Status.New),
            counts.GetValueOrDefault(Status.Paid),
            counts.GetValueOrDefault(Status.Sent)));
    }
}

public record GetOrderCountsQuery;
