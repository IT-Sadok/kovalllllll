using DroneBuilder.Domain.Entities;

namespace DroneBuilder.Application.Features.Orders;

public class OrderModel
{
    public Guid Id { get; set; }
    public Guid UserId { get; set; }
    public string UserEmail { get; set; } = string.Empty;
    public Status Status { get; set; }
    public ICollection<OrderItemModel> OrderItems { get; set; } = [];
    public decimal TotalPrice { get; set; }
    public string ShippingDetails { get; set; } = string.Empty;
    public string? Carrier { get; set; }
    public string? TrackingNumber { get; set; }
    public DateTime CreatedAt { get; set; }
    public DateTime PaymentDueAt { get; set; }
    public DateTime? PaidAt { get; set; }
    public DateTime? SentAt { get; set; }
    public DateTime? CompletedAt { get; set; }
    public DateTime? RefundedAt { get; set; }
}
