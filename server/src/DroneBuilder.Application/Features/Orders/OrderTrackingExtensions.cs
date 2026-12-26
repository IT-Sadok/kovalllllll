using DroneBuilder.Domain.Entities;

namespace DroneBuilder.Application.Features.Orders;

public static class OrderTrackingExtensions
{
    public static void SetTracking(this Order order, TrackingModel? tracking)
    {
        order.Carrier = TrimToNull(tracking?.Carrier);
        order.TrackingNumber = TrimToNull(tracking?.TrackingNumber);
    }

    private static string? TrimToNull(string? value)
    {
        return string.IsNullOrWhiteSpace(value) ? null : value.Trim();
    }
}
