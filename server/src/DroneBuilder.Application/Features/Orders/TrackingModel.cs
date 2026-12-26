namespace DroneBuilder.Application.Features.Orders;

/// <summary>Both values are set or both are empty.</summary>
public record TrackingModel(string? Carrier, string? TrackingNumber);
