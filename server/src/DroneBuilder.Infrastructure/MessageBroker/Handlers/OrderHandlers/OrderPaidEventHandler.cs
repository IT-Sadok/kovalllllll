using System.Text.Json;
using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Events.OrderEvents;
using DroneBuilder.Infrastructure.Common;
using FluentResults;
using Microsoft.Extensions.Logging;

namespace DroneBuilder.Infrastructure.MessageBroker.Handlers.OrderHandlers;

public class OrderPaidEventHandler(
    IOrderRepository orderRepository,
    IEmailSender emailSender,
    ILogger<OrderPaidEventHandler> logger) : IEventHandler
{
    public string EventType => typeof(OrderPaidEvent).FullName!;

    public async Task HandleAsync(string json, CancellationToken cancellationToken = default)
    {
        OrderPaidEvent? @event = JsonSerializer.Deserialize<OrderPaidEvent>(json, JsonSettings.JsonSerializerOptions);
        if (@event == null)
        {
            logger.LogWarning("Invalid OrderPaidEvent");
            return;
        }

        Order? order = await orderRepository.GetOrderWithCustomerAsync(@event.OrderId, cancellationToken);
        if (order?.User?.Email is null)
        {
            logger.LogWarning("OrderPaidEvent email skipped: order {OrderId} has no customer email", @event.OrderId);
            return;
        }

        Result result = await emailSender.SendOrderPaidAsync(order.User.Email, order, cancellationToken);
        result.ThrowIfEmailFailed();
    }
}
