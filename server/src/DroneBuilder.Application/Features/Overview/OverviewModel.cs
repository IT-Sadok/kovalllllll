using DroneBuilder.Application.Features.Imports;
using DroneBuilder.Application.Features.Orders;

namespace DroneBuilder.Application.Features.Overview;

public record OverviewModel(
    int NewOrders,
    int PaidOrders,
    int SentOrders,
    int UnreadConversations,
    DateTime? OldestUnreadAt,
    int ProductsWithoutSpec,
    int OutOfStockProducts,
    IReadOnlyList<DailySalesModel> Sales,
    IReadOnlyList<OrderModel> LatestOrders,
    ImportRunModel? LastImport);

public record DailySalesModel(DateTime DayStart, decimal Total, int OrderCount);
