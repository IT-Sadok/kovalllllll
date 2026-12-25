namespace DroneBuilder.Domain.Events.OrderEvents;

public class OrderPaidEvent(Guid orderId) : DomainEvent
{
    public Guid OrderId { get; init; } = orderId;
}
