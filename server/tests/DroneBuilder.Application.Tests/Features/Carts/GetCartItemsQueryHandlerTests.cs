using DroneBuilder.Application.Common.Contexts;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Application.Features.Carts;
using DroneBuilder.Application.Features.Carts.GetCartItems;
using DroneBuilder.Domain.Entities;
using FluentResults;
using NSubstitute;

namespace DroneBuilder.Application.Tests.Features.Carts;

public class GetCartItemsQueryHandlerTests
{
    private static readonly Guid UserId = Guid.NewGuid();

    [Fact]
    public async Task ExecuteAsync_ShouldReturnTheCurrentStockOfEachItem()
    {
        // Arrange
        var inStock = new CartItem { ProductId = Guid.NewGuid(), Quantity = 4 };
        var withoutStockRecord = new CartItem { ProductId = Guid.NewGuid(), Quantity = 1 };

        IUserContext userContext = Substitute.For<IUserContext>();
        userContext.UserId.Returns(UserId);

        ICartRepository cartRepository = Substitute.For<ICartRepository>();
        cartRepository.GetCartByUserIdAsync(UserId, Arg.Any<CancellationToken>())
            .Returns(new Cart { UserId = UserId, CartItems = [inStock, withoutStockRecord] });

        IWarehouseRepository warehouseRepository = Substitute.For<IWarehouseRepository>();
        warehouseRepository
            .GetAllWarehouseItemsByProductIdsAsync(Arg.Any<ICollection<Guid>>(), Arg.Any<CancellationToken>())
            .Returns(new List<WarehouseItem> { new() { ProductId = inStock.ProductId, Quantity = 2 } });

        var handler = new GetCartItemsQueryHandler(cartRepository, warehouseRepository, userContext);

        // Act
        Result<ICollection<CartItemModel>> result =
            await handler.ExecuteAsync(new GetCartItemsQuery(), CancellationToken.None);

        // Assert
        Assert.Equal(2, result.Value.Single(i => i.ProductId == inStock.ProductId).StockQuantity);
        Assert.Equal(0, result.Value.Single(i => i.ProductId == withoutStockRecord.ProductId).StockQuantity);
    }
}
