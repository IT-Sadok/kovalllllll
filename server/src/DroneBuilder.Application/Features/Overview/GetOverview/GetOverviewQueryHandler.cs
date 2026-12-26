using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Pagination;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Application.Features.Imports;
using DroneBuilder.Application.Features.Orders;
using DroneBuilder.Domain.Entities;
using FluentResults;

namespace DroneBuilder.Application.Features.Overview.GetOverview;

public class GetOverviewQueryHandler(
    IOrderRepository orderRepository,
    ISupportRepository supportRepository,
    IProductRepository productRepository,
    IWarehouseRepository warehouseRepository,
    IImportRunRepository importRunRepository)
    : IQueryHandler<GetOverviewQuery, OverviewModel>
{
    private const int SalesDays = 7;
    private const int LatestOrderCount = 4;

    public async Task<Result<OverviewModel>> ExecuteAsync(GetOverviewQuery query, CancellationToken cancellationToken)
    {
        IReadOnlyDictionary<Status, int> orderCounts = await orderRepository.CountByStatusAsync(cancellationToken);
        PagedResult<Order> latestOrders = await orderRepository.GetPagedOrdersAsync(
            new PaginationParams(1, LatestOrderCount), null, cancellationToken);
        ICollection<ImportRun> latestImports = await importRunRepository.GetRecentAsync(1, cancellationToken);

        return Result.Ok(new OverviewModel(
            orderCounts.GetValueOrDefault(Status.New),
            orderCounts.GetValueOrDefault(Status.Paid),
            orderCounts.GetValueOrDefault(Status.Sent),
            await supportRepository.CountUnreadConversationsAsync(cancellationToken),
            await supportRepository.GetOldestUnreadMessageTimeAsync(cancellationToken),
            await productRepository.CountNeedingReviewAsync(cancellationToken),
            await warehouseRepository.CountEmptyItemsAsync(cancellationToken),
            await GetDailySalesAsync(query.TimeZone, cancellationToken),
            latestOrders.Items.Select(order => order.ToModel()).ToList(),
            latestImports.FirstOrDefault()?.ToModel()));
    }

    private async Task<IReadOnlyList<DailySalesModel>> GetDailySalesAsync(string timeZoneId,
        CancellationToken cancellationToken)
    {
        TimeZoneInfo timeZone = TimeZoneInfo.FindSystemTimeZoneById(timeZoneId);
        DateTime now = DateTime.UtcNow;
        DateOnly today = ToLocalDate(now, timeZone);

        // One day more than needed, because the first local day can start before the same moment in UTC.
        IReadOnlyList<OrderSale> sales = await orderRepository.GetSalesSinceAsync(
            now.AddDays(-SalesDays - 1), cancellationToken);
        ILookup<DateOnly, OrderSale> salesByDay = sales.ToLookup(sale => ToLocalDate(sale.CreatedAt, timeZone));

        var days = new List<DailySalesModel>();
        for (int daysAgo = SalesDays - 1; daysAgo >= 0; daysAgo--)
        {
            DateOnly date = today.AddDays(-daysAgo);
            days.Add(new DailySalesModel(date, salesByDay[date].Sum(sale => sale.Total), salesByDay[date].Count()));
        }

        return days;
    }

    private static DateOnly ToLocalDate(DateTime utc, TimeZoneInfo timeZone)
        => DateOnly.FromDateTime(TimeZoneInfo.ConvertTimeFromUtc(utc, timeZone));
}

public record GetOverviewQuery(string TimeZone);
