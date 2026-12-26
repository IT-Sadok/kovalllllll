namespace DroneBuilder.Domain.Entities;

public class WarehouseItem
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid WarehouseId { get; set; }
    public Warehouse? Warehouse { get; set; }
    public Guid ProductId { get; set; }
    public Product? Product { get; set; }
    public int Quantity { get; set; }
    public ICollection<StockChange> StockChanges { get; set; } = [];

    public void ChangeByAdmin(int change, StockChangeReason reason, Guid adminId)
    {
        RecordChange(new StockChange { Change = change, Reason = reason, AdminId = adminId });
    }

    public void TakeForOrder(int quantity, Guid orderId)
    {
        RecordChange(new StockChange { Change = -quantity, Reason = StockChangeReason.OrderPlaced, OrderId = orderId });
    }

    public void ReturnFromOrder(int quantity, Guid orderId)
    {
        RecordChange(new StockChange { Change = quantity, Reason = StockChangeReason.OrderCancelled, OrderId = orderId });
    }

    private void RecordChange(StockChange stockChange)
    {
        Quantity += stockChange.Change;
        stockChange.QuantityAfter = Quantity;
        StockChanges.Add(stockChange);
    }
}
