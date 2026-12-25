using DroneBuilder.Domain.Entities;

namespace DroneBuilder.Application.Features.Carts;

public static class CartMappingExtensions
{
    public static CartModel ToModel(this Cart cart, IReadOnlyDictionary<Guid, int> stock)
    {
        if (cart == null)
        {
            return null!;
        }

        return new CartModel
        {
            UserId = cart.UserId,
            CartItems = cart.CartItems?.Select(i => i.ToModel(stock)).ToList() ?? new List<CartItemModel>(),
            TotalPrice = cart.CartItems?.Sum(x => x.Quantity * (x.Product?.Price ?? 0m)) ?? 0m,
            CreatedAt = cart.CreatedAt
        };
    }

    public static CartItemModel ToModel(this CartItem item, IReadOnlyDictionary<Guid, int> stock)
    {
        if (item == null)
        {
            return null!;
        }

        return new CartItemModel
        {
            ProductId = item.ProductId,
            Quantity = item.Quantity,
            Price = item.Product?.Price ?? 0m,
            StockQuantity = stock.GetValueOrDefault(item.ProductId),
            ProductName = item.Product?.Name ?? item.ProductName,
            ProductImageUrl = (item.Product?.Images != null && item.Product.Images.Any())
                ? (item.Product.Images.FirstOrDefault(x => x.IsPrimary) ?? item.Product.Images.First()).Url
                : string.Empty
        };
    }
}
