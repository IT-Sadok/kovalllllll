using DroneBuilder.Application.Common.Pagination;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Application.Features.Warehouses;
using DroneBuilder.Application.Features.Warehouses.GetStockChanges;
using DroneBuilder.Application.Features.Warehouses.GetWarehouseItems;
using DroneBuilder.Domain.Entities;
using FluentResults;
using NSubstitute;

namespace DroneBuilder.Application.Tests.Features.Warehouses;

public class StockQueriesTests
{
    private readonly IWarehouseRepository _warehouseRepository = Substitute.For<IWarehouseRepository>();

    [Fact]
    public async Task GetWarehouseItems_ShouldAddPartsHeldByOrders()
    {
        // Arrange
        var ordered = new WarehouseItem { ProductId = Guid.NewGuid(), Quantity = 2 };
        var notOrdered = new WarehouseItem { ProductId = Guid.NewGuid(), Quantity = 1 };
        _warehouseRepository.GetWarehouseItemsAsync(
                Arg.Any<PaginationParams>(), StockLevel.Low, "motor", Arg.Any<CancellationToken>())
            .Returns(new PagedResult<WarehouseItem> { Items = [ordered, notOrdered], TotalCount = 2 });
        _warehouseRepository.GetQuantitiesInOrdersAsync(
                Arg.Any<IReadOnlyCollection<Guid>>(), Arg.Any<CancellationToken>())
            .Returns(new Dictionary<Guid, int> { [ordered.ProductId] = 4 });

        // Act
        Result<PagedResult<WarehouseItemModel>> result = await new GetWarehouseItemsQueryHandler(_warehouseRepository)
            .ExecuteAsync(new GetWarehouseItemsQuery(new PaginationParams(), StockLevel.Low, " motor "),
                CancellationToken.None);

        // Assert
        Assert.Equal([4, 0], result.Value.Items.Select(item => item.InOrders));
    }

    [Fact]
    public async Task GetStockChanges_ShouldNameTheCustomerOrTheAdmin()
    {
        // Arrange
        var itemId = Guid.NewGuid();
        var order = new Order { ShippingDetails = """{"fullName":"Alex Pilot"}""" };
        var brokenOrder = new Order { ShippingDetails = "" };
        _warehouseRepository.GetStockChangesAsync(itemId, Arg.Any<PaginationParams>(), Arg.Any<CancellationToken>())
            .Returns(new PagedResult<StockChange>
            {
                Items =
                [
                    new StockChange { Order = order, OrderId = order.Id },
                    new StockChange { Order = brokenOrder, OrderId = brokenOrder.Id },
                    new StockChange { Admin = new User { Email = "admin@example.com" } }
                ]
            });

        // Act
        Result<PagedResult<StockChangeModel>> result = await new GetStockChangesQueryHandler(_warehouseRepository)
            .ExecuteAsync(new GetStockChangesQuery(itemId, new PaginationParams()), CancellationToken.None);

        // Assert
        Assert.Equal(["Alex Pilot", null, "admin@example.com"], result.Value.Items.Select(change => change.Person));
    }
}
