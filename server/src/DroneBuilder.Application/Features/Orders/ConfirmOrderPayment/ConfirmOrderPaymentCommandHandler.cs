using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Options;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Events.OrderEvents;
using FluentResults;
namespace DroneBuilder.Application.Features.Orders.ConfirmOrderPayment;

public class ConfirmOrderPaymentCommandHandler(
    IOrderRepository orderRepository,
    IOutboxEventService outboxService,
    MessageQueuesConfiguration queuesConfig)
    : ICommandHandler<ConfirmOrderPaymentCommand>
{
    public async Task<Result> ExecuteCommandAsync(ConfirmOrderPaymentCommand command,
        CancellationToken cancellationToken)
    {
        PaymentNotification notification = command.Notification;

        if (!notification.IsPaid)
        {
            return Result.Ok();
        }

        Order? order = await orderRepository.GetOrderByIdAsync(notification.OrderId, cancellationToken);
        if (order is null)
        {
            return Result.Fail(new NotFoundError($"Order with id {notification.OrderId} not found."));
        }

        bool wasAlreadyPaid = order.Status == Status.Paid;

        Result paidResult = order.MarkPaid(notification.SessionId, notification.AmountTotal);
        if (paidResult.IsFailed)
        {
            return paidResult;
        }

        // Stripe can send the same notification more than once.
        if (wasAlreadyPaid)
        {
            return Result.Ok();
        }

        var @event = new OrderPaidEvent(order.Id);
        await outboxService.StoreEventAsync(@event, queuesConfig.OrderQueue.Name, cancellationToken);

        await orderRepository.SaveChangesAsync(cancellationToken);

        return Result.Ok();
    }
}

public record ConfirmOrderPaymentCommand(PaymentNotification Notification);
