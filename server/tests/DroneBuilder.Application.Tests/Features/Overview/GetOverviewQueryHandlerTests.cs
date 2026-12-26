using DroneBuilder.Application.Common.Pagination;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Application.Features.Orders;
using DroneBuilder.Application.Features.Overview;
using DroneBuilder.Application.Features.Overview.GetOverview;
using DroneBuilder.Application.Features.Warehouses;
using DroneBuilder.Domain.Entities;
using FluentResults;
using NSubstitute;

namespace DroneBuilder.Application.Tests.Features.Overview;

public class GetOverviewQueryHandlerTests
{
    private static readonly IReadOnlyList<DateTime> DayStarts =
    [
        new(2026, 12, 23, 22, 0, 0, DateTimeKind.Utc),
        new(2026, 12, 24, 22, 0, 0, DateTimeKind.Utc),
        new(2026, 12, 25, 22, 0, 0, DateTimeKind.Utc)
    ];

    private readonly IOrderRepository _orderRepository = Substitute.For<IOrderRepository>();
    private readonly ISupportRepository _supportRepository = Substitute.For<ISupportRepository>();
    private readonly IProductRepository _productRepository = Substitute.For<IProductRepository>();
    private readonly IWarehouseRepository _warehouseRepository = Substitute.For<IWarehouseRepository>();
    private readonly IImportRunRepository _importRunRepository = Substitute.For<IImportRunRepository>();
    private readonly GetOverviewQueryHandler _handler;

    public GetOverviewQueryHandlerTests()
    {
        // Arrange
        _handler = new GetOverviewQueryHandler(_orderRepository, _supportRepository, _productRepository,
            _warehouseRepository, _importRunRepository);

        _orderRepository.CountByStatusAsync(Arg.Any<CancellationToken>()).Returns(new Dictionary<Status, int>());
        _orderRepository.GetPagedOrdersAsync(Arg.Any<PaginationParams>(), new OrderFilter(), Arg.Any<CancellationToken>())
            .Returns(new PagedResult<Order> { Items = [] });
        _orderRepository.GetSalesSinceAsync(Arg.Any<DateTime>(), Arg.Any<CancellationToken>())
            .Returns(new List<OrderSale>());
        _importRunRepository.GetRecentAsync(1, Arg.Any<CancellationToken>()).Returns(new List<ImportRun>());
    }

    [Fact]
    public async Task ExecuteAsync_ShouldReturnCounts()
    {
        // Arrange
        _orderRepository.CountByStatusAsync(Arg.Any<CancellationToken>())
            .Returns(new Dictionary<Status, int> { [Status.Paid] = 5, [Status.Sent] = 12, [Status.Completed] = 40 });
        _supportRepository.CountWaitingConversationsAsync(Arg.Any<CancellationToken>()).Returns(3);
        _productRepository.CountNeedingReviewAsync(Arg.Any<CancellationToken>()).Returns(15);
        _warehouseRepository.CountItemsAsync(StockLevel.Out, Arg.Any<CancellationToken>()).Returns(8);

        // Act
        OverviewModel overview = await GetOverviewAsync();

        // Assert
        Assert.Equal(0, overview.NewOrders);
        Assert.Equal(5, overview.PaidOrders);
        Assert.Equal(12, overview.SentOrders);
        Assert.Equal(3, overview.WaitingConversations);
        Assert.Equal(15, overview.ProductsWithoutSpec);
        Assert.Equal(8, overview.OutOfStockProducts);
        Assert.Null(overview.LastImport);
    }

    [Fact]
    public async Task ExecuteAsync_ShouldSumSalesPerDayAndKeepEmptyDays()
    {
        // Arrange
        ReturnSales(
            new OrderSale(DayStarts[0], 20m),
            new OrderSale(DayStarts[1].AddTicks(-1), 30m),
            new OrderSale(DayStarts[2], 100m),
            new OrderSale(DayStarts[2].AddHours(5), 50m));

        // Act
        OverviewModel overview = await GetOverviewAsync();

        // Assert
        Assert.Equal(
            [
                new DailySalesModel(DayStarts[0], 50m, 2),
                new DailySalesModel(DayStarts[1], 0m, 0),
                new DailySalesModel(DayStarts[2], 150m, 2)
            ],
            overview.Sales);
        await _orderRepository.Received(1).GetSalesSinceAsync(DayStarts[0], Arg.Any<CancellationToken>());
    }

    [Fact]
    public void Validator_ShouldAcceptDayStartsFromOldestToNewest()
    {
        Assert.True(IsValid(DayStarts));
        Assert.False(IsValid([]));
        Assert.False(IsValid(DayStarts.Reverse().ToList()));
        Assert.False(IsValid(Enumerable.Range(0, 32).Select(day => DayStarts[0].AddDays(day)).ToList()));
    }

    private static bool IsValid(IReadOnlyList<DateTime> dayStarts)
        => new GetOverviewQueryValidator().Validate(new GetOverviewQuery(dayStarts)).IsValid;

    private void ReturnSales(params OrderSale[] sales)
        => _orderRepository.GetSalesSinceAsync(Arg.Any<DateTime>(), Arg.Any<CancellationToken>()).Returns(sales.ToList());

    private async Task<OverviewModel> GetOverviewAsync()
    {
        Result<OverviewModel> result = await _handler.ExecuteAsync(new GetOverviewQuery(DayStarts), CancellationToken.None);
        return result.Value;
    }
}
