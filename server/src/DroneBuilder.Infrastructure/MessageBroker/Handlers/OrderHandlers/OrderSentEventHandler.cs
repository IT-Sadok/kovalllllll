using System.Text.Json;
using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Events.OrderEvents;
using DroneBuilder.Infrastructure.Common;
using FluentResults;
using Microsoft.Extensions.Logging;

namespace DroneBuilder.Infrastructure.MessageBroker.Handlers.OrderHandlers;

public class OrderSentEventHandler(
    IOrderRepository orderRepository,
    IEmailSender emailSender,
    ILogger<OrderSentEventHandler> logger) : IEventHandler
{
    public string EventType => typeof(OrderSentEvent).FullName!;

    public async Task HandleAsync(string json, CancellationToken cancellationToken = default)
    {
        OrderSentEvent? @event = JsonSerializer.Deserialize<OrderSentEvent>(json, JsonSettings.JsonSerializerOptions);
        if (@event == null)
        {
            logger.LogWarning("Invalid OrderSentEvent");
            return;
        }

        Order? order = await orderRepository.GetOrderWithCustomerAsync(@event.OrderId, cancellationToken);
        if (order?.User?.Email is null)
        {
            logger.LogWarning("OrderSentEvent email skipped: order {OrderId} has no customer email", @event.OrderId);
            return;
        }

        Result result = await emailSender.SendOrderSentAsync(order.User.Email, order, cancellationToken);
        result.ThrowIfEmailFailed();
    }
}
