using System.Text.Json;
using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Events.OrderEvents;
using DroneBuilder.Infrastructure.Common;
using FluentResults;
using Microsoft.Extensions.Logging;

namespace DroneBuilder.Infrastructure.MessageBroker.Handlers.OrderHandlers;

public class OrderCreatedEventHandler(
    IOrderRepository orderRepository,
    IEmailSender emailSender,
    ILogger<OrderCreatedEventHandler> logger) : IEventHandler
{
    public string EventType => typeof(OrderCreatedEvent).FullName!;

    public async Task HandleAsync(string json, CancellationToken cancellationToken = default)
    {
        OrderCreatedEvent? @event = JsonSerializer.Deserialize<OrderCreatedEvent>(json, JsonSettings.JsonSerializerOptions);
        if (@event == null)
        {
            logger.LogWarning("Invalid OrderCreatedEvent");
            return;
        }

        Order? order = await orderRepository.GetOrderWithCustomerAsync(@event.OrderId, cancellationToken);
        if (order?.User?.Email is null)
        {
            logger.LogWarning("OrderCreatedEvent email skipped: order {OrderId} has no customer email", @event.OrderId);
            return;
        }

        // A late event must not ask for money for an order that is already paid or cancelled.
        if (order.Status != Status.New)
        {
            return;
        }

        Result result = await emailSender.SendOrderPlacedAsync(order.User.Email, order, cancellationToken);
        result.ThrowIfEmailFailed();
    }
}
