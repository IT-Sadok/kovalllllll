using DroneBuilder.Domain.Entities;

namespace DroneBuilder.Application.Features.Orders;

/// <param name="Search">Start of the order number, or a part of the recipient's name or the customer's email.</param>
/// <param name="OldestFirst">Orders by the payment time, or by the creation time when the payment time is not known.</param>
public record OrderFilter(
    Status? Status = null,
    Guid? UserId = null,
    string? Search = null,
    bool OldestFirst = false);
