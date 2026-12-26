using DroneBuilder.Domain.Entities;

namespace DroneBuilder.Application.Features.Warehouses;

/// <param name="Person">The customer's name for an order, the admin's email for a manual change.</param>
public record StockChangeModel(
    Guid Id,
    int Change,
    int QuantityAfter,
    StockChangeReason Reason,
    Guid? OrderId,
    string? Person,
    DateTime CreatedAt);
