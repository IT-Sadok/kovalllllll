using System.Text.Json;
using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Events.OrderEvents;
using DroneBuilder.Infrastructure.Common;
using FluentResults;
using Microsoft.Extensions.Logging;

namespace DroneBuilder.Infrastructure.MessageBroker.Handlers.OrderHandlers;

public class OrderCancelledEventHandler(
    IOrderRepository orderRepository,
    IEmailSender emailSender,
    ILogger<OrderCancelledEventHandler> logger) : IEventHandler
{
    public string EventType => typeof(OrderCancelledEvent).FullName!;

    public async Task HandleAsync(string json, CancellationToken cancellationToken = default)
    {
        OrderCancelledEvent? @event = JsonSerializer.Deserialize<OrderCancelledEvent>(json, JsonSettings.JsonSerializerOptions);
        if (@event == null)
        {
            logger.LogWarning("Invalid OrderCancelledEvent");
            return;
        }

        Order? order = await orderRepository.GetOrderWithCustomerAsync(@event.OrderId, cancellationToken);
        if (order?.User?.Email is null)
        {
            logger.LogWarning("OrderCancelledEvent email skipped: order {OrderId} has no customer email", @event.OrderId);
            return;
        }

        Result result = await emailSender.SendOrderCancelledAsync(order.User.Email, order, @event.Reason,
            cancellationToken);
        result.ThrowIfEmailFailed();
    }
}
