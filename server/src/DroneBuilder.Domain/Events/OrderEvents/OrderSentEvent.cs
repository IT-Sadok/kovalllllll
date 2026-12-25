namespace DroneBuilder.Domain.Events.OrderEvents;

public class OrderSentEvent(Guid orderId) : DomainEvent
{
    public Guid OrderId { get; init; } = orderId;
}
