using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Contexts;
using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Common.Options;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Application.Features.Warehouses.ChangeStock;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Events.WarehouseEvents;
using FluentResults;
using NSubstitute;

namespace DroneBuilder.Application.Tests.Features.Warehouses;

public class ChangeStockCommandHandlerTests
{
    private const string WarehouseQueueName = "warehouse-queue";
    private static readonly Guid AdminId = Guid.NewGuid();

    private readonly IWarehouseRepository _warehouseRepository = Substitute.For<IWarehouseRepository>();
    private readonly IOutboxEventService _outboxService = Substitute.For<IOutboxEventService>();
    private readonly WarehouseItem _frame = new() { Quantity = 0, Product = new Product { Name = "Frame" } };
    private readonly WarehouseItem _motor = new() { Quantity = 3, Product = new Product { Name = "Motor" } };
    private readonly ChangeStockCommandHandler _handler;

    public ChangeStockCommandHandlerTests()
    {
        IUserContext userContext = Substitute.For<IUserContext>();
        userContext.UserId.Returns(AdminId);
        _warehouseRepository.GetTrackedWarehouseItemsByIdsAsync(
            Arg.Any<IReadOnlyCollection<Guid>>(), Arg.Any<CancellationToken>()).Returns([_frame, _motor]);

        _handler = new ChangeStockCommandHandler(_warehouseRepository, _outboxService,
            new MessageQueuesConfiguration { WarehouseQueue = new QueueConfiguration { Name = WarehouseQueueName } },
            userContext);
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenPartsAreAdded_ShouldChangeEveryItemAndRecordHistory()
    {
        // Act
        Result result = await ChangeAsync(10, StockChangeReason.Delivery);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal(10, _frame.Quantity);
        Assert.Equal(13, _motor.Quantity);

        StockChange change = Assert.Single(_motor.StockChanges);
        Assert.Equal(10, change.Change);
        Assert.Equal(13, change.QuantityAfter);
        Assert.Equal(StockChangeReason.Delivery, change.Reason);
        Assert.Equal(AdminId, change.AdminId);
        Assert.Null(change.OrderId);

        await _outboxService.Received(2).StoreEventAsync(
            Arg.Is<AddedQuantityToWarehouseItemEvent>(e => e.QuantityAdded == 10),
            WarehouseQueueName, Arg.Any<CancellationToken>());
        await _warehouseRepository.Received(1).SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenPartsAreTaken_ShouldRecordTheLoss()
    {
        // Arrange
        _warehouseRepository.GetTrackedWarehouseItemsByIdsAsync(
            Arg.Any<IReadOnlyCollection<Guid>>(), Arg.Any<CancellationToken>()).Returns([_motor]);

        // Act
        Result result = await _handler.ExecuteCommandAsync(
            new ChangeStockCommand([_motor.Id], -2, StockChangeReason.DamagedOrLost), CancellationToken.None);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal(1, _motor.Quantity);
        Assert.Equal(-2, Assert.Single(_motor.StockChanges).Change);
        await _outboxService.Received(1).StoreEventAsync(
            Arg.Is<RemovedQuantityFromWarehouseItemEvent>(e => e.QuantityRemoved == 2),
            WarehouseQueueName, Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenOneItemHasTooFewFreeParts_ShouldChangeNothing()
    {
        // Act
        Result result = await ChangeAsync(-1, StockChangeReason.Correction);

        // Assert
        Assert.IsType<BadRequestError>(result.Errors.Single());
        Assert.Contains("Frame", result.Errors.Single().Message);
        Assert.Equal(3, _motor.Quantity);
        Assert.Empty(_motor.StockChanges);
        await _warehouseRepository.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenAnItemIsMissing_ShouldReturnNotFound()
    {
        // Arrange
        _warehouseRepository.GetTrackedWarehouseItemsByIdsAsync(
            Arg.Any<IReadOnlyCollection<Guid>>(), Arg.Any<CancellationToken>()).Returns([_motor]);

        // Act
        Result result = await ChangeAsync(5, StockChangeReason.Delivery);

        // Assert
        Assert.IsType<NotFoundError>(result.Errors.Single());
        Assert.Equal(3, _motor.Quantity);
    }

    private Task<Result> ChangeAsync(int change, StockChangeReason reason)
        => _handler.ExecuteCommandAsync(
            new ChangeStockCommand([_frame.Id, _motor.Id], change, reason), CancellationToken.None);
}
