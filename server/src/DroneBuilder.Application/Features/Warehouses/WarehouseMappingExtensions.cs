using System.Text.Json;
using DroneBuilder.Application.Features.Orders.CreateOrder;
using DroneBuilder.Domain.Entities;

namespace DroneBuilder.Application.Features.Warehouses;

public static class WarehouseMappingExtensions
{
    public static WarehouseItemModel ToModel(this WarehouseItem item, int inOrders)
    {
        ICollection<Image> images = item.Product?.Images ?? [];
        Image? image = images.FirstOrDefault(i => i.IsPrimary) ?? images.FirstOrDefault();

        return new WarehouseItemModel
        {
            Id = item.Id,
            WarehouseId = item.WarehouseId,
            ProductId = item.ProductId,
            ProductName = item.Product != null ? item.Product.Name : "Unknown",
            ProductImageUrl = image?.Url,
            Quantity = item.Quantity,
            InOrders = inOrders
        };
    }

    public static StockChangeModel ToModel(this StockChange change)
    {
        string? person = change.Order is null ? change.Admin?.Email : GetRecipientName(change.Order);

        return new StockChangeModel(
            change.Id,
            change.Change,
            change.QuantityAfter,
            change.Reason,
            change.OrderId,
            person,
            change.CreatedAt);
    }

    public static WarehouseModel ToModel(this Warehouse warehouse)
    {
        if (warehouse == null)
        {
            return null!;
        }

        return new WarehouseModel
        {
            Name = warehouse.Name,
            CreatedAt = warehouse.CreatedAt
        };
    }

    private static string? GetRecipientName(Order order)
    {
        try
        {
            ShippingDetailsModel? shipping =
                JsonSerializer.Deserialize<ShippingDetailsModel>(order.ShippingDetails, JsonSerializerOptions.Web);
            return shipping?.FullName;
        }
        catch (JsonException)
        {
            return null;
        }
    }
}
