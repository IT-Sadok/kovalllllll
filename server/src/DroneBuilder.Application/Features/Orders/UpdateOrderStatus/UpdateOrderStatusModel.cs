using DroneBuilder.Domain.Entities;

namespace DroneBuilder.Application.Features.Orders.UpdateOrderStatus;

public record UpdateOrderStatusModel(Status Status, TrackingModel? Tracking);
