namespace DroneBuilder.Application.Features.Warehouses;

public class WarehouseItemModel
{
    public Guid Id { get; set; }
    public Guid WarehouseId { get; set; }
    public Guid ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string? ProductImageUrl { get; set; }

    /// <summary>Parts that are free to sell.</summary>
    public int Quantity { get; set; }

    /// <summary>Parts of new and paid orders. They are still on the shelf until the order is sent.</summary>
    public int InOrders { get; set; }
}
