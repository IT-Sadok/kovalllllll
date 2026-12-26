using DroneBuilder.Application.Common.Pagination;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Application.Features.Orders;
using DroneBuilder.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace DroneBuilder.Infrastructure.Repositories;

public class OrderRepository(ApplicationDbContext dbContext) : IOrderRepository
{
    private static readonly Status[] SaleStatuses = [Status.Paid, Status.Sent, Status.Completed];

    public async Task CreateOrderAsync(Order order, CancellationToken cancellationToken = default)
    {
        await dbContext.Orders.AddAsync(order, cancellationToken);
    }

    public async Task<PagedResult<Order>> GetOrdersByUserIdAsync(
        Guid userId,
        PaginationParams pagination,
        CancellationToken cancellationToken = default)
    {
        IOrderedQueryable<Order> query = dbContext.Orders
            .Where(o => o.UserId == userId)
            .Include(o => o.OrderItems)
                .ThenInclude(oi => oi.Product)
                    .ThenInclude(p => p!.Images)
            .OrderByDescending(o => o.CreatedAt)
            .ThenBy(o => o.Id);

        int totalCount = await query.CountAsync(cancellationToken);

        List<Order> items = await query
            .Skip((pagination.Page - 1) * pagination.PageSize)
            .Take(pagination.PageSize)
            .ToListAsync(cancellationToken);

        return new PagedResult<Order>
        {
            Items = items,
            TotalCount = totalCount,
            Page = pagination.Page,
            PageSize = pagination.PageSize
        };
    }

    public async Task<PagedResult<Order>> GetPagedOrdersAsync(
        PaginationParams pagination,
        Status? status,
        Guid? userId,
        CancellationToken cancellationToken = default)
    {
        IOrderedQueryable<Order> query = dbContext.Orders
            .Where(o => status == null || o.Status == status)
            .Where(o => userId == null || o.UserId == userId)
            .Include(o => o.OrderItems)
                .ThenInclude(oi => oi.Product)
                    .ThenInclude(p => p!.Images)
            .Include(o => o.User)
            .OrderByDescending(o => o.CreatedAt)
            .ThenBy(o => o.Id);

        int totalCount = await query.CountAsync(cancellationToken);

        List<Order> items = await query
            .Skip((pagination.Page - 1) * pagination.PageSize)
            .Take(pagination.PageSize)
            .ToListAsync(cancellationToken);

        return new PagedResult<Order>
        {
            Items = items,
            TotalCount = totalCount,
            Page = pagination.Page,
            PageSize = pagination.PageSize
        };
    }

    public async Task<Order?> GetOrderByIdAsync(Guid orderId, CancellationToken cancellationToken = default)
    {
        return await dbContext.Orders
            .Include(o => o.OrderItems)
                .ThenInclude(oi => oi.Product)
                    .ThenInclude(p => p!.Images)
            .FirstOrDefaultAsync(o => o.Id == orderId, cancellationToken);
    }

    public async Task<Order?> GetOrderWithCustomerAsync(Guid orderId, CancellationToken cancellationToken = default)
    {
        return await dbContext.Orders
            .AsNoTracking()
            .Include(o => o.OrderItems)
            .Include(o => o.User)
            .FirstOrDefaultAsync(o => o.Id == orderId, cancellationToken);
    }

    public async Task<List<Guid>> GetUnpaidOrderIdsDueBeforeAsync(DateTime moment,
        CancellationToken cancellationToken = default)
    {
        return await dbContext.Orders
            .Where(o => o.Status == Status.New && o.PaymentDueAt <= moment)
            .OrderBy(o => o.PaymentDueAt)
            .Select(o => o.Id)
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyDictionary<Status, int>> CountByStatusAsync(
        CancellationToken cancellationToken = default)
    {
        return await dbContext.Orders
            .GroupBy(o => o.Status)
            .Select(g => new { Status = g.Key, Count = g.Count() })
            .ToDictionaryAsync(x => x.Status, x => x.Count, cancellationToken);
    }

    public async Task<IReadOnlyList<OrderSale>> GetSalesSinceAsync(DateTime moment,
        CancellationToken cancellationToken = default)
    {
        return await dbContext.Orders
            .Where(o => o.CreatedAt >= moment && SaleStatuses.Contains(o.Status))
            .Select(o => new OrderSale(o.CreatedAt, o.TotalPrice))
            .ToListAsync(cancellationToken);
    }

    public async Task SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        await dbContext.SaveChangesAsync(cancellationToken);
    }
}
