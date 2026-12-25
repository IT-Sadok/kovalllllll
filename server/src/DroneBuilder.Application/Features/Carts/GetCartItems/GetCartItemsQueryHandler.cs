using DroneBuilder.Application.Common.Contexts;
using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using FluentResults;
namespace DroneBuilder.Application.Features.Carts.GetCartItems;

public class GetCartItemsQueryHandler(
    ICartRepository cartRepository,
    IWarehouseRepository warehouseRepository,
    IUserContext userContext)
    : IQueryHandler<GetCartItemsQuery, ICollection<CartItemModel>>
{
    public async Task<Result<ICollection<CartItemModel>>> ExecuteAsync(GetCartItemsQuery itemsQuery,
        CancellationToken cancellationToken)
    {
        Cart? cart = await cartRepository.GetCartByUserIdAsync(userContext.UserId, cancellationToken);

        if (cart is null)
        {
            return Result.Ok<ICollection<CartItemModel>>([]);
        }

        List<Guid> productIds = cart.CartItems.Select(ci => ci.ProductId).ToList();
        ICollection<WarehouseItem> warehouseItems =
            await warehouseRepository.GetAllWarehouseItemsByProductIdsAsync(productIds, cancellationToken);
        Dictionary<Guid, int> stock = warehouseItems.ToDictionary(wi => wi.ProductId, wi => wi.Quantity);

        ICollection<CartItemModel> items = cart.CartItems.Select(ci => ci.ToModel(stock)).ToList();

        return Result.Ok(items);
    }
}

public record GetCartItemsQuery();
