namespace DroneBuilder.Domain.Events.OrderEvents;

public enum OrderCancellationReason
{
    ByCustomer = 0,
    PaymentTimeRanOut = 1,
    ByShop = 2
}
