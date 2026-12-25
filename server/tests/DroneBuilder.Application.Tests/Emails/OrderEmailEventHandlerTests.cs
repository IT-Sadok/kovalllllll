using System.Text.Json;
using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Events.OrderEvents;
using DroneBuilder.Infrastructure.MessageBroker.Handlers.OrderHandlers;
using FluentResults;
using Microsoft.Extensions.Logging.Abstractions;
using NSubstitute;

namespace DroneBuilder.Application.Tests.Emails;

public class OrderEmailEventHandlerTests
{
    private const string Email = "pilot@example.com";

    private readonly IOrderRepository _orderRepository = Substitute.For<IOrderRepository>();
    private readonly IEmailSender _emailSender = Substitute.For<IEmailSender>();
    private readonly Order _order = new() { User = new User { Email = Email } };

    public OrderEmailEventHandlerTests()
    {
        _orderRepository.GetOrderWithCustomerAsync(_order.Id, Arg.Any<CancellationToken>()).Returns(_order);
        _emailSender.SendOrderPlacedAsync(Email, _order, Arg.Any<CancellationToken>()).Returns(Result.Ok());
        _emailSender.SendOrderCancelledAsync(Email, _order, Arg.Any<OrderCancellationReason>(),
            Arg.Any<CancellationToken>()).Returns(Result.Ok());
    }

    [Theory]
    [InlineData(Status.New, 1)]
    [InlineData(Status.Paid, 0)]
    [InlineData(Status.Cancelled, 0)]
    public async Task OrderCreated_ShouldAskForPaymentOnlyWhileTheOrderIsUnpaid(Status status, int expectedEmails)
    {
        _order.Status = status;
        var handler = new OrderCreatedEventHandler(_orderRepository, _emailSender,
            NullLogger<OrderCreatedEventHandler>.Instance);

        await handler.HandleAsync(JsonSerializer.Serialize(new OrderCreatedEvent(_order.Id, Guid.NewGuid())));

        await _emailSender.Received(expectedEmails).SendOrderPlacedAsync(Email, _order, Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task OrderCancelled_ShouldPassTheReasonOn()
    {
        var handler = new OrderCancelledEventHandler(_orderRepository, _emailSender,
            NullLogger<OrderCancelledEventHandler>.Instance);

        await handler.HandleAsync(JsonSerializer.Serialize(
            new OrderCancelledEvent(_order.Id, OrderCancellationReason.PaymentTimeRanOut)));

        await _emailSender.Received(1).SendOrderCancelledAsync(Email, _order,
            OrderCancellationReason.PaymentTimeRanOut, Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task OrderPaid_WhenEmailFails_ShouldThrowSoTheEventIsRetried()
    {
        _emailSender.SendOrderPaidAsync(Email, _order, Arg.Any<CancellationToken>())
            .Returns(Result.Fail(new BadRequestError("Could not send the email.")));
        var handler = new OrderPaidEventHandler(_orderRepository, _emailSender,
            NullLogger<OrderPaidEventHandler>.Instance);

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            handler.HandleAsync(JsonSerializer.Serialize(new OrderPaidEvent(_order.Id))));
    }
}
