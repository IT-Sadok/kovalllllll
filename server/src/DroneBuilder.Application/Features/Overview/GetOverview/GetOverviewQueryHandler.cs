using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Pagination;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Application.Features.Imports;
using DroneBuilder.Application.Features.Orders;
using DroneBuilder.Application.Features.Warehouses;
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
    private const int LatestOrderCount = 4;

    public async Task<Result<OverviewModel>> ExecuteAsync(GetOverviewQuery query, CancellationToken cancellationToken)
    {
        IReadOnlyDictionary<Status, int> orderCounts = await orderRepository.CountByStatusAsync(cancellationToken);
        PagedResult<Order> latestOrders = await orderRepository.GetPagedOrdersAsync(
            new PaginationParams(1, LatestOrderCount), new OrderFilter(), cancellationToken);
        ICollection<ImportRun> latestImports = await importRunRepository.GetRecentAsync(1, cancellationToken);

        return Result.Ok(new OverviewModel(
            orderCounts.GetValueOrDefault(Status.New),
            orderCounts.GetValueOrDefault(Status.Paid),
            orderCounts.GetValueOrDefault(Status.Sent),
            await supportRepository.CountWaitingConversationsAsync(cancellationToken),
            await supportRepository.GetLongestWaitingMessageTimeAsync(cancellationToken),
            await productRepository.CountNeedingReviewAsync(cancellationToken),
            await warehouseRepository.CountItemsAsync(StockLevel.Out, cancellationToken),
            await GetDailySalesAsync(query.DayStarts, cancellationToken),
            latestOrders.Items.Select(order => order.ToModel()).ToList(),
            latestImports.FirstOrDefault()?.ToModel()));
    }

    private async Task<IReadOnlyList<DailySalesModel>> GetDailySalesAsync(IReadOnlyList<DateTime> dayStarts,
        CancellationToken cancellationToken)
    {
        IReadOnlyList<OrderSale> sales = await orderRepository.GetSalesSinceAsync(dayStarts[0], cancellationToken);

        var days = new List<DailySalesModel>();
        for (int i = 0; i < dayStarts.Count; i++)
        {
            DateTime start = dayStarts[i];
            DateTime end = i + 1 < dayStarts.Count ? dayStarts[i + 1] : DateTime.MaxValue;
            List<OrderSale> daySales = sales.Where(sale => sale.CreatedAt >= start && sale.CreatedAt < end).ToList();
            days.Add(new DailySalesModel(start, daySales.Sum(sale => sale.Total), daySales.Count));
        }

        return days;
    }
}

/// <param name="DayStarts">UTC moments when each day begins for the admin, oldest first.</param>
public record GetOverviewQuery(IReadOnlyList<DateTime> DayStarts);
