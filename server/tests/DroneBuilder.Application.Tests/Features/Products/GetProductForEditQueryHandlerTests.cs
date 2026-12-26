using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Application.Features.Products.GetProductForEdit;
using DroneBuilder.Domain.Entities;
using FluentResults;
using NSubstitute;

namespace DroneBuilder.Application.Tests.Features.Products;

public class GetProductForEditQueryHandlerTests
{
    private readonly IProductRepository _productRepository = Substitute.For<IProductRepository>();
    private readonly IWarehouseRepository _warehouseRepository = Substitute.For<IWarehouseRepository>();
    private readonly GetProductForEditQueryHandler _handler;

    private static readonly Guid ProductId = Guid.NewGuid();

    public GetProductForEditQueryHandlerTests()
    {
        _handler = new GetProductForEditQueryHandler(_productRepository, _warehouseRepository);
    }

    [Fact]
    public async Task ExecuteAsync_WhenValueWasEdited_ShouldReturnStockAndImportedValue()
    {
        // Arrange
        var product = new Product
        {
            Id = ProductId,
            Price = 17.99m,
            Edits = [new ProductEdit { ProductId = ProductId, Field = "price", ImportedValue = "19.49" }]
        };
        _productRepository.GetProductByIdAsync(ProductId, Arg.Any<CancellationToken>()).Returns(product);
        _warehouseRepository.GetWarehouseItemByProductIdAsync(ProductId, Arg.Any<CancellationToken>())
            .Returns(new WarehouseItem { ProductId = ProductId, Quantity = 7 });

        // Act
        Result<ProductForEditModel> result =
            await _handler.ExecuteAsync(new GetProductForEditQuery(ProductId), CancellationToken.None);

        // Assert
        Assert.Equal(7, result.Value.Product.StockQuantity);
        Assert.Equal(19.49m, result.Value.ImportedValues["price"].GetDecimal());
    }

    [Fact]
    public async Task ExecuteAsync_WhenProductNotFound_ShouldReturnNotFound()
    {
        // Act
        Result<ProductForEditModel> result =
            await _handler.ExecuteAsync(new GetProductForEditQuery(ProductId), CancellationToken.None);

        // Assert
        Assert.True(result.HasError<NotFoundError>());
    }
}
