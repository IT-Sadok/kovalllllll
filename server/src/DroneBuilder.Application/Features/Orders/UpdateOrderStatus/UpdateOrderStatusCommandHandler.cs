using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Options;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Events.OrderEvents;
using FluentResults;
namespace DroneBuilder.Application.Features.Orders.UpdateOrderStatus;

public class UpdateOrderStatusCommandHandler(
    IOrderRepository orderRepository,
    IWarehouseRepository warehouseRepository,
    IPaymentGateway paymentGateway,
    IOutboxEventService outboxService,
    MessageQueuesConfiguration queuesConfig)
    : ICommandHandler<UpdateOrderStatusCommand>
{
    private static readonly Dictionary<Status, Status[]> AllowedTransitions = new()
    {
        [Status.New] = [Status.Paid, Status.Cancelled],
        [Status.Paid] = [Status.Sent, Status.Cancelled],
        [Status.Sent] = [Status.Completed],
        [Status.Completed] = [],
        [Status.Cancelled] = []
    };

    public async Task<Result> ExecuteCommandAsync(UpdateOrderStatusCommand command, CancellationToken cancellationToken)
    {
        Order? order = await orderRepository.GetOrderByIdAsync(command.OrderId, cancellationToken);
        if (order is null)
        {
            return Result.Fail(new NotFoundError($"Order with ID {command.OrderId} not found."));
        }

        if (!Enum.IsDefined(typeof(Status), command.NewStatus))
        {
            return Result.Fail(new BadRequestError($"Invalid status value: {command.NewStatus}"));
        }

        if (!AllowedTransitions.TryGetValue(order.Status, out Status[]? allowedStatuses)
            || !allowedStatuses.Contains(command.NewStatus))
        {
            return Result.Fail(new BadRequestError(
                $"Cannot change order status from {order.Status} to {command.NewStatus}."));
        }

        if (command.NewStatus == Status.Cancelled)
        {
            Result paymentResult = await paymentGateway.ClosePendingPaymentAsync(order, cancellationToken);
            if (paymentResult.IsFailed)
            {
                return paymentResult;
            }

            Result restockResult = await warehouseRepository.RestockAsync(order, cancellationToken);
            if (restockResult.IsFailed)
            {
                return restockResult;
            }

            // A refund cannot be undone, so it comes after every check that can stop the cancellation.
            Result refundResult = await paymentGateway.RefundPaymentAsync(order, cancellationToken);
            if (refundResult.IsFailed)
            {
                return refundResult;
            }
        }

        order.Status = command.NewStatus;
        SetStatusTime(order);

        if (command.NewStatus == Status.Sent)
        {
            order.SetTracking(command.Tracking);
        }

        await StoreStatusEventAsync(order, cancellationToken);

        await orderRepository.SaveChangesAsync(cancellationToken);

        return Result.Ok();
    }

    private static void SetStatusTime(Order order)
    {
        switch (order.Status)
        {
            case Status.Paid:
                order.PaidAt = DateTime.UtcNow;
                break;
            case Status.Sent:
                order.SentAt = DateTime.UtcNow;
                break;
            case Status.Completed:
                order.CompletedAt = DateTime.UtcNow;
                break;
        }
    }

    private async Task StoreStatusEventAsync(Order order, CancellationToken cancellationToken)
    {
        string queueName = queuesConfig.OrderQueue.Name;

        switch (order.Status)
        {
            case Status.Paid:
                await outboxService.StoreEventAsync(new OrderPaidEvent(order.Id), queueName, cancellationToken);
                break;
            case Status.Sent:
                await outboxService.StoreEventAsync(new OrderSentEvent(order.Id), queueName, cancellationToken);
                break;
            case Status.Cancelled:
                await outboxService.StoreEventAsync(
                    new OrderCancelledEvent(order.Id, OrderCancellationReason.ByShop), queueName, cancellationToken);
                break;
        }
    }
}

public record UpdateOrderStatusCommand(Guid OrderId, Status NewStatus, TrackingModel? Tracking = null);
