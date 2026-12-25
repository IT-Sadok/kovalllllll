using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Contexts;
using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Common.Options;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Application.Features.Carts.AddItemToCart;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Events.CartEvents;
using FluentResults;
using NSubstitute;
namespace DroneBuilder.Application.Tests.Features.Carts;

public class AddItemToCartCommandHandlerTests
{
    private readonly ICartRepository _cartRepository;
    private readonly IOutboxEventService _outboxService;
    private readonly IWarehouseRepository _warehouseRepository;
    private readonly IProductRepository _productRepository;
    private readonly AddItemToCartCommandHandler _handler;

    private const string CartQueueName = "cart-queue";
    private static readonly Guid UserId = Guid.NewGuid();
    private static readonly Guid ProductId = Guid.NewGuid();
    private const string ProductName = "Test Product";
    private const int ValidQuantity = 5;
    private const int WarehouseQuantity = 100;

    public AddItemToCartCommandHandlerTests()
    {
        // Arrange
        _cartRepository = Substitute.For<ICartRepository>();
        _outboxService = Substitute.For<IOutboxEventService>();
        _warehouseRepository = Substitute.For<IWarehouseRepository>();
        _productRepository = Substitute.For<IProductRepository>();
        IUserContext userContext = Substitute.For<IUserContext>();

        var queuesConfig = new MessageQueuesConfiguration
        {
            CartQueue = new QueueConfiguration { Name = CartQueueName }
        };

        userContext.UserId.Returns(UserId);

        _handler = new AddItemToCartCommandHandler(
            _cartRepository,
            _outboxService,
            _warehouseRepository,
            _productRepository,
            queuesConfig,
            userContext);
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenAddingNewItemToExistingCart_ShouldAddItemWithoutTakingStock()
    {
        // Arrange
        var command = new AddItemToCartCommand(ProductId, ValidQuantity);

        var product = new Product
        {
            Id = ProductId,
            Name = ProductName
        };

        var warehouseItem = new WarehouseItem
        {
            ProductId = ProductId,
            Quantity = WarehouseQuantity
        };

        var existingCart = new Cart
        {
            Id = Guid.NewGuid(),
            UserId = UserId,
            CartItems = new List<CartItem>()
        };

        _productRepository.GetProductByIdAsync(ProductId, Arg.Any<CancellationToken>())
            .Returns(product);

        _warehouseRepository.GetWarehouseItemByProductIdAsync(ProductId, Arg.Any<CancellationToken>())
            .Returns(warehouseItem);

        _cartRepository.GetCartByUserIdAsync(UserId, Arg.Any<CancellationToken>())
            .Returns(existingCart);

        // Act
        await _handler.ExecuteCommandAsync(command, CancellationToken.None);

        // Assert
        await _cartRepository.Received(1).AddCartItemAsync(
            Arg.Is<CartItem>(ci =>
                ci.ProductId == ProductId &&
                ci.ProductName == ProductName &&
                ci.Quantity == ValidQuantity),
            Arg.Any<CancellationToken>());

        Assert.Equal(WarehouseQuantity, warehouseItem.Quantity);

        await _outboxService.Received(1).StoreEventAsync(
            Arg.Is<AddedItemToCartEvent>(e =>
                e.UserId == UserId &&
                e.ProductId == ProductId &&
                e.ProductName == ProductName &&
                e.Quantity == ValidQuantity),
            CartQueueName,
            Arg.Any<CancellationToken>());

        await _cartRepository.Received(1).SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenItemAlreadyInCart_ShouldIncreaseQuantity()
    {
        // Arrange
        var command = new AddItemToCartCommand(ProductId, ValidQuantity);
        const int initialCartItemQuantity = 3;

        var product = new Product
        {
            Id = ProductId,
            Name = ProductName
        };

        var warehouseItem = new WarehouseItem
        {
            ProductId = ProductId,
            Quantity = WarehouseQuantity
        };

        var existingCartItem = new CartItem
        {
            ProductId = ProductId,
            ProductName = ProductName,
            Quantity = initialCartItemQuantity
        };

        var existingCart = new Cart
        {
            Id = Guid.NewGuid(),
            UserId = UserId,
            CartItems = new List<CartItem> { existingCartItem }
        };

        _productRepository.GetProductByIdAsync(ProductId, Arg.Any<CancellationToken>())
            .Returns(product);

        _warehouseRepository.GetWarehouseItemByProductIdAsync(ProductId, Arg.Any<CancellationToken>())
            .Returns(warehouseItem);

        _cartRepository.GetCartByUserIdAsync(UserId, Arg.Any<CancellationToken>())
            .Returns(existingCart);

        // Act
        await _handler.ExecuteCommandAsync(command, CancellationToken.None);

        // Assert
        Assert.Equal(initialCartItemQuantity + ValidQuantity, existingCartItem.Quantity);

        await _cartRepository.DidNotReceive().AddCartItemAsync(
            Arg.Is<CartItem>(ci =>
                ci.ProductId == ProductId &&
                ci.ProductName == ProductName &&
                ci.Quantity == ValidQuantity),
            Arg.Any<CancellationToken>());

        Assert.Equal(WarehouseQuantity, warehouseItem.Quantity);

        await _cartRepository.Received(1).SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenCartDoesNotExist_ShouldCreateNewCart()
    {
        // Arrange
        var command = new AddItemToCartCommand(ProductId, ValidQuantity);

        var product = new Product
        {
            Id = ProductId,
            Name = ProductName,
        };

        var warehouseItem = new WarehouseItem
        {
            ProductId = ProductId,
            Quantity = WarehouseQuantity
        };

        _productRepository.GetProductByIdAsync(ProductId, Arg.Any<CancellationToken>())
            .Returns(product);

        _warehouseRepository.GetWarehouseItemByProductIdAsync(ProductId, Arg.Any<CancellationToken>())
            .Returns(warehouseItem);

        _cartRepository.GetCartByUserIdAsync(UserId, Arg.Any<CancellationToken>())
            .Returns((Cart)null!);

        // Act
        await _handler.ExecuteCommandAsync(command, CancellationToken.None);

        // Assert
        await _cartRepository.Received(1).CreateCartAsync(
            Arg.Is<Cart>(c =>
                c.UserId == UserId &&
                c.CartItems != null),
            Arg.Any<CancellationToken>());

        await _cartRepository.Received(1).AddCartItemAsync(
            Arg.Is<CartItem>(ci =>
                ci.ProductId == ProductId &&
                ci.Quantity == ValidQuantity),
            Arg.Any<CancellationToken>());

        await _cartRepository.Received(1).SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenProductNotFound_ShouldReturnFailedResultWithNotFoundError()
    {
        // Arrange
        var command = new AddItemToCartCommand(ProductId, ValidQuantity);

        _productRepository.GetProductByIdAsync(ProductId, Arg.Any<CancellationToken>())
            .Returns((Product)null!);

        // Act & Assert
        Result result = await _handler.ExecuteCommandAsync(command, CancellationToken.None);

        Assert.True(result.IsFailed);
        Assert.True(result.HasError<NotFoundError>());

        Assert.Equal($"Product with ID {ProductId} not found.", result.Errors[0].Message);

        await _warehouseRepository.DidNotReceive().GetWarehouseItemByProductIdAsync(
            Arg.Is<Guid>(id => id == ProductId),
            Arg.Any<CancellationToken>());

        await _cartRepository.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenWarehouseItemNotFound_ShouldReturnFailedResultWithNotFoundError()
    {
        // Arrange
        var command = new AddItemToCartCommand(ProductId, ValidQuantity);

        var product = new Product
        {
            Id = ProductId,
            Name = ProductName
        };

        _productRepository.GetProductByIdAsync(ProductId, Arg.Any<CancellationToken>())
            .Returns(product);

        _warehouseRepository.GetWarehouseItemByProductIdAsync(ProductId, Arg.Any<CancellationToken>())
            .Returns((WarehouseItem)null!);

        // Act & Assert
        Result result = await _handler.ExecuteCommandAsync(command, CancellationToken.None);

        Assert.True(result.IsFailed);
        Assert.True(result.HasError<NotFoundError>());

        Assert.Equal($"Warehouse item for product ID {ProductId} not found.", result.Errors[0].Message);

        await _cartRepository.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenStockIsInsufficient_ShouldFailWithoutTouchingWarehouse()
    {
        // Arrange
        const int availableQuantity = 2;
        var command = new AddItemToCartCommand(ProductId, ValidQuantity);

        var product = new Product
        {
            Id = ProductId,
            Name = ProductName
        };

        var warehouseItem = new WarehouseItem
        {
            ProductId = ProductId,
            Quantity = availableQuantity
        };

        _productRepository.GetProductByIdAsync(ProductId, Arg.Any<CancellationToken>())
            .Returns(product);

        _warehouseRepository.GetWarehouseItemByProductIdAsync(ProductId, Arg.Any<CancellationToken>())
            .Returns(warehouseItem);

        // Act & Assert
        Result result = await _handler.ExecuteCommandAsync(command, CancellationToken.None);

        Assert.True(result.IsFailed);
        Assert.True(result.HasError<BadRequestError>());

        Assert.Equal(
            "Not enough items in stock.",
            result.Errors[0].Message);

        Assert.Equal(availableQuantity, warehouseItem.Quantity);

        await _cartRepository.DidNotReceive().AddCartItemAsync(Arg.Any<CartItem>(), Arg.Any<CancellationToken>());
        await _cartRepository.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenCartAlreadyHoldsPartOfTheStock_ShouldCountItAsWell()
    {
        // Arrange
        var command = new AddItemToCartCommand(ProductId, 2);
        var existingCartItem = new CartItem { ProductId = ProductId, ProductName = ProductName, Quantity = 4 };

        _productRepository.GetProductByIdAsync(ProductId, Arg.Any<CancellationToken>())
            .Returns(new Product { Id = ProductId, Name = ProductName });

        _warehouseRepository.GetWarehouseItemByProductIdAsync(ProductId, Arg.Any<CancellationToken>())
            .Returns(new WarehouseItem { ProductId = ProductId, Quantity = 5 });

        _cartRepository.GetCartByUserIdAsync(UserId, Arg.Any<CancellationToken>())
            .Returns(new Cart { UserId = UserId, CartItems = [existingCartItem] });

        // Act
        Result result = await _handler.ExecuteCommandAsync(command, CancellationToken.None);

        // Assert
        Assert.True(result.HasError<BadRequestError>());
        Assert.Equal(4, existingCartItem.Quantity);
        await _cartRepository.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());
    }
}
