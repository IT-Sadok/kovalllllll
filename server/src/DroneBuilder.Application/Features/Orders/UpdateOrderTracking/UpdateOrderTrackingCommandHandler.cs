using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using FluentResults;

namespace DroneBuilder.Application.Features.Orders.UpdateOrderTracking;

public class UpdateOrderTrackingCommandHandler(IOrderRepository orderRepository)
    : ICommandHandler<UpdateOrderTrackingCommand>
{
    public async Task<Result> ExecuteCommandAsync(UpdateOrderTrackingCommand command, CancellationToken cancellationToken)
    {
        Order? order = await orderRepository.GetOrderByIdAsync(command.OrderId, cancellationToken);
        if (order is null)
        {
            return Result.Fail(new NotFoundError($"Order with ID {command.OrderId} not found."));
        }

        if (order.Status is not (Status.Sent or Status.Completed))
        {
            return Result.Fail(new BadRequestError("Only a sent order can have a tracking number."));
        }

        order.SetTracking(command.Tracking);
        await orderRepository.SaveChangesAsync(cancellationToken);

        return Result.Ok();
    }
}

public record UpdateOrderTrackingCommand(Guid OrderId, TrackingModel Tracking);
