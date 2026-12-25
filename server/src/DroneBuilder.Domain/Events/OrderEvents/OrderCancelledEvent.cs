namespace DroneBuilder.Domain.Events.OrderEvents;

public class OrderCancelledEvent(Guid orderId, OrderCancellationReason reason) : DomainEvent
{
    public Guid OrderId { get; init; } = orderId;
    public OrderCancellationReason Reason { get; init; } = reason;
}
