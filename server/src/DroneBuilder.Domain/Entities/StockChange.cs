namespace DroneBuilder.Domain.Entities;

public class StockChange
{
    // Left empty on purpose: EF Core treats a new entity with a filled key as an existing row when it finds it through a navigation.
    public Guid Id { get; set; }
    public Guid WarehouseItemId { get; set; }
    public WarehouseItem? WarehouseItem { get; set; }
    public int Change { get; set; }
    public int QuantityAfter { get; set; }
    public StockChangeReason Reason { get; set; }
    public Guid? OrderId { get; set; }
    public Order? Order { get; set; }
    public Guid? AdminId { get; set; }
    public User? Admin { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
