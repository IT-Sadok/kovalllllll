using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Options;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Application.Features.Orders.ExpireOrder;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Events.OrderEvents;
using FluentResults;
using NSubstitute;

namespace DroneBuilder.Application.Tests.Features.Orders;

public class ExpireOrderCommandHandlerTests
{
    private const string SessionId = "cs_test";
    private const long OrderTotalMinor = 12345;

    private readonly IOrderRepository _orderRepository = Substitute.For<IOrderRepository>();
    private readonly IWarehouseRepository _warehouseRepository = Substitute.For<IWarehouseRepository>();
    private readonly IPaymentGateway _paymentGateway = Substitute.For<IPaymentGateway>();
    private readonly IOutboxEventService _outbox = Substitute.For<IOutboxEventService>();
    private readonly MessageQueuesConfiguration _queues = new()
    {
        OrderQueue = new QueueConfiguration { Name = "order-queue" }
    };
    private readonly ExpireOrderCommandHandler _handler;

    private readonly WarehouseItem _stock = new() { ProductId = Guid.NewGuid(), Quantity = 10 };
    private readonly Order _order;

    public ExpireOrderCommandHandlerTests()
    {
        _order = new Order
        {
            TotalPrice = 123.45m,
            PaymentDueAt = DateTime.UtcNow.AddMinutes(-1),
            OrderItems = [new OrderItem { ProductId = _stock.ProductId, Quantity = 4 }]
        };

        _orderRepository.GetOrderByIdAsync(_order.Id, Arg.Any<CancellationToken>()).Returns(_order);
        _warehouseRepository.GetWarehouseItemByProductIdAsync(_stock.ProductId, Arg.Any<CancellationToken>())
            .Returns(_stock);

        _handler = new ExpireOrderCommandHandler(
            _orderRepository, _warehouseRepository, _paymentGateway, _outbox, _queues);
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenPaymentNeverStarted_ShouldCancelAndRestock()
    {
        // Act
        Result result = await ExpireAsync();

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal(Status.Cancelled, _order.Status);
        Assert.Equal(14, _stock.Quantity);
        await _outbox.Received(1).StoreEventAsync(Arg.Is<OrderCancelledEvent>(e => e.OrderId == _order.Id && e.Reason == OrderCancellationReason.PaymentTimeRanOut), "order-queue",
            Arg.Any<CancellationToken>());
        await _orderRepository.Received(1).SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenCheckoutIsOpen_ShouldCloseItBeforeCancelling()
    {
        // Arrange
        SetUpSession(PaymentSessionStatus.Open);

        // Act
        await ExpireAsync();

        // Assert
        await _paymentGateway.Received(1).ExpireCheckoutSessionAsync(SessionId, Arg.Any<CancellationToken>());
        Assert.Equal(Status.Cancelled, _order.Status);
        Assert.Equal(14, _stock.Quantity);
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenAlreadyPaid_ShouldMarkPaidAndKeepTheStock()
    {
        // Arrange
        SetUpSession(PaymentSessionStatus.Paid);

        // Act
        await ExpireAsync();

        // Assert
        Assert.Equal(Status.Paid, _order.Status);
        await _outbox.Received(1).StoreEventAsync(Arg.Is<OrderPaidEvent>(e => e.OrderId == _order.Id), "order-queue",
            Arg.Any<CancellationToken>());
        Assert.Equal(10, _stock.Quantity);
        await _orderRepository.Received(1).SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenPaymentIsProcessing_ShouldWait()
    {
        // Arrange
        SetUpSession(PaymentSessionStatus.Processing);

        // Act
        await ExpireAsync();

        // Assert
        Assert.Equal(Status.New, _order.Status);
        Assert.Equal(10, _stock.Quantity);
        await _orderRepository.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenThereIsStillTimeToPay_ShouldChangeNothing()
    {
        // Arrange
        _order.PaymentDueAt = DateTime.UtcNow.AddMinutes(1);

        // Act
        await ExpireAsync();

        // Assert
        Assert.Equal(Status.New, _order.Status);
        Assert.Equal(10, _stock.Quantity);
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenOrderIsNoLongerNew_ShouldChangeNothing()
    {
        // Arrange
        _order.Status = Status.Paid;

        // Act
        await ExpireAsync();

        // Assert
        Assert.Equal(Status.Paid, _order.Status);
        Assert.Equal(10, _stock.Quantity);
    }

    private Task<Result> ExpireAsync()
        => _handler.ExecuteCommandAsync(new ExpireOrderCommand(_order.Id), CancellationToken.None);

    private void SetUpSession(PaymentSessionStatus status)
    {
        _order.PaymentSessionId = SessionId;
        _paymentGateway.GetCheckoutSessionAsync(SessionId, Arg.Any<CancellationToken>())
            .Returns(new PaymentSession(SessionId, null, status, OrderTotalMinor));
    }
}
