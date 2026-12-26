using DroneBuilder.Application.Common.Pagination;
using DroneBuilder.Application.Features.Orders;
using DroneBuilder.Domain.Entities;

namespace DroneBuilder.Application.Common.Repositories;

public interface IOrderRepository
{
    Task CreateOrderAsync(Order order, CancellationToken cancellationToken = default);
    Task<Order?> GetOrderByIdAsync(Guid orderId, CancellationToken cancellationToken = default);
    Task<Order?> GetOrderWithCustomerAsync(Guid orderId, CancellationToken cancellationToken = default);

    Task<PagedResult<Order>> GetOrdersByUserIdAsync(
        Guid userId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default);

    Task<PagedResult<Order>> GetPagedOrdersAsync(
        PaginationParams pagination,
        Status? status,
        Guid? userId,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyDictionary<Status, int>> CountByStatusAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<OrderSale>> GetSalesSinceAsync(DateTime moment, CancellationToken cancellationToken = default);

    Task<List<Guid>> GetUnpaidOrderIdsDueBeforeAsync(DateTime moment, CancellationToken cancellationToken = default);
    Task SaveChangesAsync(CancellationToken cancellationToken = default);
}
