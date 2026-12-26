using DroneBuilder.Application.Common.Pagination;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Application.Features.Orders;
using DroneBuilder.Application.Features.Overview;
using DroneBuilder.Application.Features.Overview.GetOverview;
using DroneBuilder.Domain.Entities;
using FluentResults;
using NSubstitute;

namespace DroneBuilder.Application.Tests.Features.Overview;

public class GetOverviewQueryHandlerTests
{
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
        _orderRepository.GetPagedOrdersAsync(Arg.Any<PaginationParams>(), null, Arg.Any<CancellationToken>())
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
        _supportRepository.CountUnreadConversationsAsync(Arg.Any<CancellationToken>()).Returns(3);
        _productRepository.CountNeedingReviewAsync(Arg.Any<CancellationToken>()).Returns(15);
        _warehouseRepository.CountEmptyItemsAsync(Arg.Any<CancellationToken>()).Returns(8);

        // Act
        OverviewModel overview = await GetOverviewAsync("UTC");

        // Assert
        Assert.Equal(0, overview.NewOrders);
        Assert.Equal(5, overview.PaidOrders);
        Assert.Equal(12, overview.SentOrders);
        Assert.Equal(3, overview.UnreadConversations);
        Assert.Equal(15, overview.ProductsWithoutSpec);
        Assert.Equal(8, overview.OutOfStockProducts);
        Assert.Null(overview.LastImport);
    }

    [Fact]
    public async Task ExecuteAsync_ShouldSumSalesPerDayAndKeepEmptyDays()
    {
        // Arrange
        DateTime today = DateTime.UtcNow.Date;
        ReturnSales(
            new OrderSale(today, 100m),
            new OrderSale(today, 50m),
            new OrderSale(today.AddDays(-6), 20m),
            new OrderSale(today.AddDays(-7), 999m));

        // Act
        OverviewModel overview = await GetOverviewAsync("UTC");

        // Assert
        Assert.Equal(7, overview.Sales.Count);
        Assert.Equal(new DailySalesModel(DateOnly.FromDateTime(today.AddDays(-6)), 20m, 1), overview.Sales[0]);
        Assert.Equal(new DailySalesModel(DateOnly.FromDateTime(today.AddDays(-1)), 0m, 0), overview.Sales[5]);
        Assert.Equal(new DailySalesModel(DateOnly.FromDateTime(today), 150m, 2), overview.Sales[6]);
    }

    [Fact]
    public async Task ExecuteAsync_ShouldCountSaleOnTheLocalDayOfTheAdmin()
    {
        // Arrange
        DateTime lateEveningUtc = DateTime.UtcNow.Date.AddDays(-3).AddHours(23);
        ReturnSales(new OrderSale(lateEveningUtc, 100m));

        // Act
        OverviewModel overview = await GetOverviewAsync("Asia/Tokyo");

        // Assert
        DailySalesModel day = Assert.Single(overview.Sales, sale => sale.OrderCount > 0);
        Assert.Equal(DateOnly.FromDateTime(lateEveningUtc).AddDays(1), day.Date);
    }

    [Theory]
    [InlineData("Europe/Kyiv", true)]
    [InlineData("Europe/Kiev", true)]
    [InlineData("Mars/Olympus", false)]
    [InlineData("", false)]
    public void Validator_ShouldAcceptOnlyKnownTimeZones(string timeZone, bool isValid)
    {
        Assert.Equal(isValid, new GetOverviewQueryValidator().Validate(new GetOverviewQuery(timeZone)).IsValid);
    }

    private void ReturnSales(params OrderSale[] sales)
        => _orderRepository.GetSalesSinceAsync(Arg.Any<DateTime>(), Arg.Any<CancellationToken>()).Returns(sales.ToList());

    private async Task<OverviewModel> GetOverviewAsync(string timeZone)
    {
        Result<OverviewModel> result = await _handler.ExecuteAsync(new GetOverviewQuery(timeZone), CancellationToken.None);
        return result.Value;
    }
}
