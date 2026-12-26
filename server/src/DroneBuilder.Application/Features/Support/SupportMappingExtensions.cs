using DroneBuilder.Application.Features.Builds.SavedBuilds;
using DroneBuilder.Domain.Entities;

namespace DroneBuilder.Application.Features.Support;

public static class SupportMappingExtensions
{
    public static SupportMessageModel ToModel(this SupportMessage message)
        => new(message.Id, message.FromAdmin, message.Text, GetProduct(message), GetOrder(message), GetBuild(message),
            message.CreatedAt);

    public static SupportMessageModel ToAdminModel(this SupportMessage message)
        => message.ToModel() with { AdminEmail = message.Admin?.Email };

    private static SupportProductModel? GetProduct(SupportMessage message)
    {
        Product? product = message.Product;
        if (product is null)
        {
            return null;
        }

        return new SupportProductModel(product.Id, product.Name, product.Price, GetImageUrl(product),
            !product.IsDeleted);
    }

    private static SupportOrderModel? GetOrder(SupportMessage message)
    {
        Order? order = message.Order;
        if (order is null)
        {
            return null;
        }

        return new SupportOrderModel(order.Id, order.Status, order.TotalPrice, order.CreatedAt);
    }

    private static SupportBuildModel? GetBuild(SupportMessage message)
    {
        if (message.BuildItems.Count == 0)
        {
            return null;
        }

        List<SavedBuildItemModel> items = message.BuildItems
            .Where(i => i.Product is not null)
            .Select(i => new SavedBuildItemModel(
                i.ProductId,
                i.Product!.Name,
                i.Product.Category,
                i.Product.Price,
                i.Quantity,
                GetImageUrl(i.Product),
                !i.Product.IsDeleted))
            .OrderBy(i => i.Category)
            .ToList();

        return new SupportBuildModel(message.BuildName, items);
    }

    private static string? GetImageUrl(Product product)
    {
        Image? image = product.Images.FirstOrDefault(i => i.IsPrimary) ?? product.Images.FirstOrDefault();
        return image?.Url;
    }
}
