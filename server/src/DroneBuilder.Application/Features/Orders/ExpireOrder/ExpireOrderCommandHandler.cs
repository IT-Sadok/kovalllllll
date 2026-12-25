using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Options;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Events.OrderEvents;
using FluentResults;

namespace DroneBuilder.Application.Features.Orders.ExpireOrder;

public class ExpireOrderCommandHandler(
    IOrderRepository orderRepository,
    IWarehouseRepository warehouseRepository,
    IPaymentGateway paymentGateway,
    IOutboxEventService outboxService,
    MessageQueuesConfiguration queuesConfig)
    : ICommandHandler<ExpireOrderCommand>
{
    public async Task<Result> ExecuteCommandAsync(ExpireOrderCommand command, CancellationToken cancellationToken)
    {
        Order? order = await orderRepository.GetOrderByIdAsync(command.OrderId, cancellationToken);
        if (order is null)
        {
            return Result.Fail(new NotFoundError($"Order with id {command.OrderId} not found."));
        }

        if (order.Status != Status.New || order.PaymentDueAt > DateTime.UtcNow)
        {
            return Result.Ok();
        }

        PaymentSession? session = order.PaymentSessionId is null
            ? null
            : await paymentGateway.GetCheckoutSessionAsync(order.PaymentSessionId, cancellationToken);

        if (session?.Status == PaymentSessionStatus.Processing)
        {
            return Result.Ok();
        }

        if (session?.Status == PaymentSessionStatus.Paid)
        {
            Result paidResult = order.MarkPaid(session.Id, session.AmountTotal);
            if (paidResult.IsFailed)
            {
                return paidResult;
            }

            var paidEvent = new OrderPaidEvent(order.Id);
            await outboxService.StoreEventAsync(paidEvent, queuesConfig.OrderQueue.Name, cancellationToken);

            await orderRepository.SaveChangesAsync(cancellationToken);

            return Result.Ok();
        }

        if (session?.Status == PaymentSessionStatus.Open)
        {
            await paymentGateway.ExpireCheckoutSessionAsync(session.Id, cancellationToken);
        }

        Result restockResult = await warehouseRepository.RestockAsync(order, cancellationToken);
        if (restockResult.IsFailed)
        {
            return restockResult;
        }

        order.Status = Status.Cancelled;

        var cancelledEvent = new OrderCancelledEvent(order.Id, OrderCancellationReason.PaymentTimeRanOut);
        await outboxService.StoreEventAsync(cancelledEvent, queuesConfig.OrderQueue.Name, cancellationToken);

        await orderRepository.SaveChangesAsync(cancellationToken);

        return Result.Ok();
    }
}

public record ExpireOrderCommand(Guid OrderId);
