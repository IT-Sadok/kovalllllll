namespace DroneBuilder.Application.Features.Orders;

/// <summary>Orders that are still in progress.</summary>
public record OrderCountsModel(int New, int Paid, int Sent);
