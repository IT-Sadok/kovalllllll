using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Common.Options;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Application.Features.Orders;
using DroneBuilder.Application.Features.Orders.UpdateOrderStatus;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Events.OrderEvents;
using FluentResults;
using NSubstitute;
namespace DroneBuilder.Application.Tests.Features.Orders;

public class UpdateOrderStatusCommandHandlerTests
{
    private readonly IOrderRepository _orderRepository;
    private readonly IWarehouseRepository _warehouseRepository;
    private readonly IPaymentGateway _paymentGateway;
    private readonly IOutboxEventService _outbox = Substitute.For<IOutboxEventService>();
    private readonly MessageQueuesConfiguration _queues = new()
    {
        OrderQueue = new QueueConfiguration { Name = "order-queue" }
    };
    private readonly UpdateOrderStatusCommandHandler _handler;

    private const string SessionId = "cs_test_1";
    private static readonly Guid OrderId = Guid.NewGuid();
    private static readonly Guid ProductId = Guid.NewGuid();

    public UpdateOrderStatusCommandHandlerTests()
    {
        _orderRepository = Substitute.For<IOrderRepository>();
        _warehouseRepository = Substitute.For<IWarehouseRepository>();
        _paymentGateway = Substitute.For<IPaymentGateway>();
        _handler = new UpdateOrderStatusCommandHandler(
            _orderRepository, _warehouseRepository, _paymentGateway, _outbox, _queues);
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenTransitionIsAllowed_ShouldUpdateStatus()
    {
        // Arrange
        var command = new UpdateOrderStatusCommand(OrderId, Status.Sent);
        var order = new Order { Id = OrderId, Status = Status.Paid };

        _orderRepository.GetOrderByIdAsync(OrderId, Arg.Any<CancellationToken>()).Returns(order);

        // Act
        await _handler.ExecuteCommandAsync(command, CancellationToken.None);

        // Assert
        Assert.Equal(Status.Sent, order.Status);
        await _outbox.Received(1).StoreEventAsync(Arg.Is<OrderSentEvent>(e => e.OrderId == OrderId), "order-queue",
            Arg.Any<CancellationToken>());
        await _orderRepository.Received(1).SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Theory]
    [InlineData(Status.New, Status.Paid)]
    [InlineData(Status.Paid, Status.Sent)]
    [InlineData(Status.Sent, Status.Completed)]
    [InlineData(Status.New, Status.Cancelled)]
    public async Task ExecuteCommandAsync_ShouldSaveTheTimeOfTheReachedStepOnly(Status current, Status next)
    {
        // Arrange
        var order = new Order { Id = OrderId, Status = current };
        _orderRepository.GetOrderByIdAsync(OrderId, Arg.Any<CancellationToken>()).Returns(order);
        _warehouseRepository.GetAllWarehouseItemsByProductIdsAsync(default!, default).ReturnsForAnyArgs([]);

        // Act
        Result result = await _handler.ExecuteCommandAsync(new UpdateOrderStatusCommand(OrderId, next), CancellationToken.None);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal(next == Status.Paid, order.PaidAt is not null);
        Assert.Equal(next == Status.Sent, order.SentAt is not null);
        Assert.Equal(next == Status.Completed, order.CompletedAt is not null);
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenSentWithTracking_ShouldSaveItTrimmed()
    {
        // Arrange
        var order = new Order { Id = OrderId, Status = Status.Paid };
        _orderRepository.GetOrderByIdAsync(OrderId, Arg.Any<CancellationToken>()).Returns(order);
        var command = new UpdateOrderStatusCommand(OrderId, Status.Sent, new TrackingModel(" Nova Poshta ", " 2045 "));

        // Act
        await _handler.ExecuteCommandAsync(command, CancellationToken.None);

        // Assert
        Assert.Equal("Nova Poshta", order.Carrier);
        Assert.Equal("2045", order.TrackingNumber);
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenCompleted_ShouldKeepTracking()
    {
        // Arrange
        var order = new Order { Id = OrderId, Status = Status.Sent, Carrier = "Nova Poshta", TrackingNumber = "2045" };
        _orderRepository.GetOrderByIdAsync(OrderId, Arg.Any<CancellationToken>()).Returns(order);

        // Act
        await _handler.ExecuteCommandAsync(new UpdateOrderStatusCommand(OrderId, Status.Completed), CancellationToken.None);

        // Assert
        Assert.Equal("Nova Poshta", order.Carrier);
        Assert.Equal("2045", order.TrackingNumber);
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenShopCancels_ShouldTellTheCustomerWhoCancelled()
    {
        // Arrange
        var order = new Order { Id = OrderId, Status = Status.Paid };
        _orderRepository.GetOrderByIdAsync(OrderId, Arg.Any<CancellationToken>()).Returns(order);

        // Act
        await _handler.ExecuteCommandAsync(new UpdateOrderStatusCommand(OrderId, Status.Cancelled), CancellationToken.None);

        // Assert
        await _outbox.Received(1).StoreEventAsync(Arg.Is<OrderCancelledEvent>(e => e.Reason == OrderCancellationReason.ByShop), "order-queue",
            Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenOrderNotFound_ShouldReturnFailedResultWithNotFoundError()
    {
        // Arrange
        var command = new UpdateOrderStatusCommand(OrderId, Status.Sent);
        _orderRepository.GetOrderByIdAsync(OrderId, Arg.Any<CancellationToken>()).Returns((Order)null!);

        // Act & Assert
        Result result = await _handler.ExecuteCommandAsync(command, CancellationToken.None);

        Assert.True(result.IsFailed);
        Assert.True(result.HasError<NotFoundError>());
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenInvalidStatus_ShouldReturnFailedResultWithBadRequestError()
    {
        // Arrange
        var command = new UpdateOrderStatusCommand(OrderId, (Status)999);
        var order = new Order { Id = OrderId, Status = Status.New };

        _orderRepository.GetOrderByIdAsync(OrderId, Arg.Any<CancellationToken>()).Returns(order);

        // Act & Assert
        Result result = await _handler.ExecuteCommandAsync(command, CancellationToken.None);

        Assert.True(result.IsFailed);
        Assert.True(result.HasError<BadRequestError>());
    }

    [Theory]
    [InlineData(Status.New, Status.Sent)]
    [InlineData(Status.New, Status.Completed)]
    [InlineData(Status.Sent, Status.Cancelled)]
    [InlineData(Status.Completed, Status.New)]
    [InlineData(Status.Cancelled, Status.Paid)]
    public async Task ExecuteCommandAsync_WhenTransitionIsNotAllowed_ShouldReturnFailedResultWithBadRequestError(
        Status currentStatus,
        Status newStatus)
    {
        // Arrange
        var command = new UpdateOrderStatusCommand(OrderId, newStatus);
        var order = new Order { Id = OrderId, Status = currentStatus };

        _orderRepository.GetOrderByIdAsync(OrderId, Arg.Any<CancellationToken>()).Returns(order);

        // Act & Assert
        Result result = await _handler.ExecuteCommandAsync(command, CancellationToken.None);

        Assert.True(result.IsFailed);
        Assert.True(result.HasError<BadRequestError>());

        Assert.Equal(currentStatus, order.Status);

        await _orderRepository.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenOrderIsCancelled_ShouldReturnQuantityToWarehouse()
    {
        // Arrange
        var command = new UpdateOrderStatusCommand(OrderId, Status.Cancelled);

        var order = new Order
        {
            Id = OrderId,
            Status = Status.Paid,
            OrderItems = [new OrderItem { ProductId = ProductId, Quantity = 3 }]
        };

        var warehouseItem = new WarehouseItem { ProductId = ProductId, Quantity = 7 };

        _orderRepository.GetOrderByIdAsync(OrderId, Arg.Any<CancellationToken>()).Returns(order);

        _warehouseRepository.GetWarehouseItemByProductIdAsync(
                Arg.Is<Guid>(id => id == ProductId),
                Arg.Any<CancellationToken>())
            .Returns(warehouseItem);

        // Act
        Result result = await _handler.ExecuteCommandAsync(command, CancellationToken.None);

        // Assert
        Assert.True(result.IsSuccess);

        Assert.Equal(Status.Cancelled, order.Status);
        Assert.Equal(10, warehouseItem.Quantity);

        await _orderRepository.Received(1).SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenPaidOrderIsCancelled_ShouldRefundThePayment()
    {
        // Arrange
        Order order = PaidOrder(PaymentSessionStatus.Paid);
        _paymentGateway.RefundAsync(SessionId, Arg.Any<CancellationToken>()).Returns(Result.Ok());

        // Act
        Result result = await _handler.ExecuteCommandAsync(new UpdateOrderStatusCommand(OrderId, Status.Cancelled),
            CancellationToken.None);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal(Status.Cancelled, order.Status);
        Assert.NotNull(order.RefundedAt);
        await _paymentGateway.Received(1).RefundAsync(SessionId, Arg.Any<CancellationToken>());
        await _orderRepository.Received(1).SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenRefundFails_ShouldLeaveTheOrderPaid()
    {
        // Arrange
        Order order = PaidOrder(PaymentSessionStatus.Paid);
        _paymentGateway.RefundAsync(SessionId, Arg.Any<CancellationToken>())
            .Returns(Result.Fail(new ConflictError("Not refunded.")));

        // Act
        Result result = await _handler.ExecuteCommandAsync(new UpdateOrderStatusCommand(OrderId, Status.Cancelled),
            CancellationToken.None);

        // Assert
        Assert.True(result.HasError<ConflictError>());
        Assert.Equal(Status.Paid, order.Status);
        Assert.Null(order.RefundedAt);
        await _outbox.DidNotReceiveWithAnyArgs().StoreEventAsync<OrderCancelledEvent>(default!, default!, default);
        await _orderRepository.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Theory]
    [InlineData(PaymentSessionStatus.Open, 1)]
    [InlineData(PaymentSessionStatus.Expired, 0)]
    public async Task ExecuteCommandAsync_WhenOrderWasMarkedPaidByHand_ShouldCancelWithoutRefund(
        PaymentSessionStatus sessionStatus, int expectedClosedSessions)
    {
        // Arrange
        Order order = PaidOrder(sessionStatus);

        // Act
        Result result = await _handler.ExecuteCommandAsync(new UpdateOrderStatusCommand(OrderId, Status.Cancelled),
            CancellationToken.None);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal(Status.Cancelled, order.Status);
        Assert.Null(order.RefundedAt);
        await _paymentGateway.DidNotReceive().RefundAsync(Arg.Any<string>(), Arg.Any<CancellationToken>());
        await _paymentGateway.Received(expectedClosedSessions)
            .ExpireCheckoutSessionAsync(SessionId, Arg.Any<CancellationToken>());
    }

    [Theory]
    [InlineData(PaymentSessionStatus.Processing)]
    [InlineData(null)]
    public async Task ExecuteCommandAsync_WhenPaymentCannotBeRefundedYet_ShouldLeaveTheOrderPaid(
        PaymentSessionStatus? sessionStatus)
    {
        // Arrange
        Order order = PaidOrder(sessionStatus);

        // Act
        Result result = await _handler.ExecuteCommandAsync(new UpdateOrderStatusCommand(OrderId, Status.Cancelled),
            CancellationToken.None);

        // Assert
        Assert.True(result.HasError<ConflictError>());
        Assert.Equal(Status.Paid, order.Status);
        await _orderRepository.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    private Order PaidOrder(PaymentSessionStatus? sessionStatus)
    {
        var order = new Order { Id = OrderId, Status = Status.Paid, PaymentSessionId = SessionId };
        PaymentSession? session = sessionStatus is null
            ? null
            : new PaymentSession(SessionId, null, sessionStatus.Value, 0);

        _orderRepository.GetOrderByIdAsync(OrderId, Arg.Any<CancellationToken>()).Returns(order);
        _paymentGateway.GetCheckoutSessionAsync(SessionId, Arg.Any<CancellationToken>()).Returns(session);

        return order;
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenWarehouseItemMissingOnCancel_ShouldRecreateItAndRestock()
    {
        // Arrange
        var command = new UpdateOrderStatusCommand(OrderId, Status.Cancelled);
        var warehouse = new Warehouse { Id = Guid.NewGuid() };

        var order = new Order
        {
            Id = OrderId,
            Status = Status.New,
            OrderItems = [new OrderItem { ProductId = ProductId, Quantity = 3 }]
        };

        _orderRepository.GetOrderByIdAsync(OrderId, Arg.Any<CancellationToken>()).Returns(order);
        _warehouseRepository.GetWarehouseAsync(Arg.Any<CancellationToken>()).Returns(warehouse);

        _warehouseRepository.GetWarehouseItemByProductIdAsync(
                Arg.Is<Guid>(id => id == ProductId),
                Arg.Any<CancellationToken>())
            .Returns((WarehouseItem)null!);

        // Act
        Result result = await _handler.ExecuteCommandAsync(command, CancellationToken.None);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal(Status.Cancelled, order.Status);

        await _warehouseRepository.Received(1).AddWarehouseItemAsync(
            Arg.Is<WarehouseItem>(wi =>
                wi.ProductId == ProductId && wi.WarehouseId == warehouse.Id && wi.Quantity == 3),
            Arg.Any<CancellationToken>());

        await _orderRepository.Received(1).SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenWarehouseMissingOnCancel_ShouldReturnNotFound()
    {
        // Arrange
        var command = new UpdateOrderStatusCommand(OrderId, Status.Cancelled);

        var order = new Order
        {
            Id = OrderId,
            Status = Status.New,
            OrderItems = [new OrderItem { ProductId = ProductId, Quantity = 3 }]
        };

        _orderRepository.GetOrderByIdAsync(OrderId, Arg.Any<CancellationToken>()).Returns(order);
        _warehouseRepository.GetWarehouseAsync(Arg.Any<CancellationToken>()).Returns((Warehouse)null!);

        _warehouseRepository.GetWarehouseItemByProductIdAsync(
                Arg.Is<Guid>(id => id == ProductId),
                Arg.Any<CancellationToken>())
            .Returns((WarehouseItem)null!);

        // Act
        Result result = await _handler.ExecuteCommandAsync(command, CancellationToken.None);

        // Assert
        Assert.True(result.IsFailed);
        Assert.True(result.HasError<NotFoundError>());
        Assert.Equal(Status.New, order.Status);

        await _orderRepository.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());
    }
}
