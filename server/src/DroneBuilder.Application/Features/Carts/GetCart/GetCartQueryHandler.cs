using DroneBuilder.Application.Common.Contexts;
using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using FluentResults;
namespace DroneBuilder.Application.Features.Carts.GetCart;

public class GetCartQueryHandler(
    ICartRepository cartRepository,
    IWarehouseRepository warehouseRepository,
    IUserContext userContext)
    : IQueryHandler<GetCartQuery, CartModel>
{
    public async Task<Result<CartModel>> ExecuteAsync(GetCartQuery query, CancellationToken cancellationToken)
    {
        Cart cart = await cartRepository.GetCartByUserIdAsync(userContext.UserId, cancellationToken)
                    ?? new Cart { UserId = userContext.UserId };

        List<Guid> productIds = cart.CartItems.Select(ci => ci.ProductId).ToList();
        ICollection<WarehouseItem> warehouseItems =
            await warehouseRepository.GetAllWarehouseItemsByProductIdsAsync(productIds, cancellationToken);
        Dictionary<Guid, int> stock = warehouseItems.ToDictionary(wi => wi.ProductId, wi => wi.Quantity);

        return Result.Ok(cart.ToModel(stock));
    }
}

public record GetCartQuery();
