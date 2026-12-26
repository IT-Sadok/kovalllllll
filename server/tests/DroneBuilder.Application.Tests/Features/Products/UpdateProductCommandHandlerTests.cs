using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Application.Features.Products;
using DroneBuilder.Application.Features.Products.UpdateProduct;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Entities.Components;
using FluentResults;
using NSubstitute;

namespace DroneBuilder.Application.Tests.Features.Products;

public class UpdateProductCommandHandlerTests
{
    private readonly IProductRepository _productRepository;
    private readonly UpdateProductCommandHandler _handler;

    private static readonly Guid ProductId = Guid.NewGuid();
    private const string OriginalName = "Old Product";
    private const string UpdatedName = "Updated Product";
    private const decimal OriginalPrice = 100m;
    private const decimal UpdatedPrice = 150m;
    private const ProductCategory OriginalCategory = ProductCategory.Frame;
    private const ProductCategory UpdatedCategory = ProductCategory.Accessory;

    public UpdateProductCommandHandlerTests()
    {
        // Arrange
        _productRepository = Substitute.For<IProductRepository>();

        _handler = new UpdateProductCommandHandler(
            _productRepository);
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenAllFieldsProvided_ShouldUpdateAllFields()
    {
        // Arrange
        var updateModel = new UpdateProductRequestModel
        {
            Name = UpdatedName,
            Price = UpdatedPrice,
            Category = UpdatedCategory
        };
        var command = new UpdateProductCommand(ProductId, updateModel);

        var existingProduct = new Product
        {
            Id = ProductId,
            Name = OriginalName,
            Price = OriginalPrice,
            Category = OriginalCategory
        };

        var expectedProductModel = new ProductModel
        {
            Id = ProductId,
            Name = UpdatedName,
            Price = UpdatedPrice,
            Category = UpdatedCategory
        };

        _productRepository.GetProductByIdAsync(
                Arg.Is<Guid>(id => id == ProductId),
                Arg.Any<CancellationToken>())
            .Returns(existingProduct);

        // Act
        Result<ProductModel> result = await _handler.ExecuteCommandAsync(command, CancellationToken.None);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.NotNull(result.Value);
        Assert.Equal(UpdatedName, result.Value.Name);
        Assert.Equal(UpdatedPrice, result.Value.Price);
        Assert.Equal(UpdatedCategory, result.Value.Category);

        Assert.Equal(UpdatedName, existingProduct.Name);
        Assert.Equal(UpdatedPrice, existingProduct.Price);
        Assert.Equal(UpdatedCategory, existingProduct.Category);

        await _productRepository.Received(1).SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenProductNotFound_ShouldReturnFailedResultWithNotFoundError()
    {
        // Arrange
        var updateModel = new UpdateProductRequestModel
        {
            Name = UpdatedName
        };
        var command = new UpdateProductCommand(ProductId, updateModel);

        _productRepository.GetProductByIdAsync(
                Arg.Is<Guid>(id => id == ProductId),
                Arg.Any<CancellationToken>())
            .Returns((Product)null!);

        // Act & Assert
        Result<ProductModel> result = await _handler.ExecuteCommandAsync(command, CancellationToken.None);

        Assert.True(result.IsFailed);
        Assert.True(result.HasError<NotFoundError>());

        Assert.Equal($"Product with id {ProductId} not found.", result.Errors[0].Message);

        await _productRepository.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());

    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenOnlyNameProvided_ShouldUpdateOnlyName()
    {
        // Arrange
        var updateModel = new UpdateProductRequestModel
        {
            Name = UpdatedName,
            Price = null,
            Category = null
        };
        var command = new UpdateProductCommand(ProductId, updateModel);

        var existingProduct = new Product
        {
            Id = ProductId,
            Name = OriginalName,
            Price = OriginalPrice,
            Category = OriginalCategory
        };

        _productRepository.GetProductByIdAsync(
                Arg.Is<Guid>(id => id == ProductId),
                Arg.Any<CancellationToken>())
            .Returns(existingProduct);

        // Act
        await _handler.ExecuteCommandAsync(command, CancellationToken.None);

        // Assert
        Assert.Equal(UpdatedName, existingProduct.Name);
        Assert.Equal(OriginalPrice, existingProduct.Price);
        Assert.Equal(OriginalCategory, existingProduct.Category);

        await _productRepository.Received(1).SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenOnlyPriceProvided_ShouldUpdateOnlyPrice()
    {
        // Arrange
        var updateModel = new UpdateProductRequestModel
        {
            Name = null,
            Price = UpdatedPrice,
            Category = null
        };
        var command = new UpdateProductCommand(ProductId, updateModel);

        var existingProduct = new Product
        {
            Id = ProductId,
            Name = OriginalName,
            Price = OriginalPrice,
            Category = OriginalCategory
        };

        _productRepository.GetProductByIdAsync(
                Arg.Is<Guid>(id => id == ProductId),
                Arg.Any<CancellationToken>())
            .Returns(existingProduct);

        // Act
        await _handler.ExecuteCommandAsync(command, CancellationToken.None);

        // Assert
        Assert.Equal(OriginalName, existingProduct.Name);
        Assert.Equal(UpdatedPrice, existingProduct.Price);
        Assert.Equal(OriginalCategory, existingProduct.Category);

        await _productRepository.Received(1).SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenCategoryChangeConflictsWithSpec_ShouldReturnBadRequest()
    {
        // Arrange
        var existingProduct = new Product
        {
            Id = ProductId,
            Category = ProductCategory.Motor,
            Spec = new MotorSpec { ProductId = ProductId }
        };

        _productRepository.GetProductByIdAsync(ProductId, Arg.Any<CancellationToken>())
            .Returns(existingProduct);

        var command = new UpdateProductCommand(ProductId,
            new UpdateProductRequestModel { Category = ProductCategory.Battery });

        // Act
        Result<ProductModel> result = await _handler.ExecuteCommandAsync(command, CancellationToken.None);

        // Assert
        Assert.True(result.HasError<BadRequestError>());
        Assert.Equal(ProductCategory.Motor, existingProduct.Category);
        await _productRepository.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenCategoryMatchesExistingSpec_ShouldUpdate()
    {
        // Arrange
        var existingProduct = new Product
        {
            Id = ProductId,
            Category = ProductCategory.Motor,
            Spec = new MotorSpec { ProductId = ProductId }
        };

        _productRepository.GetProductByIdAsync(ProductId, Arg.Any<CancellationToken>())
            .Returns(existingProduct);

        var command = new UpdateProductCommand(ProductId,
            new UpdateProductRequestModel { Category = ProductCategory.Motor, Name = UpdatedName });

        // Act
        Result<ProductModel> result = await _handler.ExecuteCommandAsync(command, CancellationToken.None);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.Equal(UpdatedName, existingProduct.Name);
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenManufacturerAndWeightProvided_ShouldSetThem()
    {
        // Arrange
        var existingProduct = new Product { Id = ProductId, Name = OriginalName };

        _productRepository.GetProductByIdAsync(ProductId, Arg.Any<CancellationToken>())
            .Returns(existingProduct);

        var command = new UpdateProductCommand(ProductId,
            new UpdateProductRequestModel { Manufacturer = " T-Motor ", WeightGrams = 32.9m });

        // Act
        await _handler.ExecuteCommandAsync(command, CancellationToken.None);

        // Assert
        Assert.Equal("T-Motor", existingProduct.Manufacturer);
        Assert.Equal(32.9m, existingProduct.WeightGrams);
        Assert.Equal(OriginalName, existingProduct.Name);
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenManufacturerEmptyAndWeightZero_ShouldClearThem()
    {
        // Arrange
        var existingProduct = new Product { Id = ProductId, Manufacturer = "T-Motor", WeightGrams = 32.9m };

        _productRepository.GetProductByIdAsync(ProductId, Arg.Any<CancellationToken>())
            .Returns(existingProduct);

        var command = new UpdateProductCommand(ProductId,
            new UpdateProductRequestModel { Manufacturer = "", WeightGrams = 0 });

        // Act
        await _handler.ExecuteCommandAsync(command, CancellationToken.None);

        // Assert
        Assert.Null(existingProduct.Manufacturer);
        Assert.Null(existingProduct.WeightGrams);
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenManufacturerAndWeightOmitted_ShouldKeepThem()
    {
        // Arrange
        var existingProduct = new Product { Id = ProductId, Manufacturer = "T-Motor", WeightGrams = 32.9m };

        _productRepository.GetProductByIdAsync(ProductId, Arg.Any<CancellationToken>())
            .Returns(existingProduct);

        var command = new UpdateProductCommand(ProductId, new UpdateProductRequestModel { Name = UpdatedName });

        // Act
        await _handler.ExecuteCommandAsync(command, CancellationToken.None);

        // Assert
        Assert.Equal("T-Motor", existingProduct.Manufacturer);
        Assert.Equal(32.9m, existingProduct.WeightGrams);
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenPartialUpdate_ShouldReturnUpdatedModel()
    {
        // Arrange
        var updateModel = new UpdateProductRequestModel
        {
            Name = UpdatedName,
            Price = UpdatedPrice,
            Category = null
        };
        var command = new UpdateProductCommand(ProductId, updateModel);

        var existingProduct = new Product
        {
            Id = ProductId,
            Name = OriginalName,
            Price = OriginalPrice,
            Category = OriginalCategory
        };

        var expectedProductModel = new ProductModel
        {
            Id = ProductId,
            Name = UpdatedName,
            Price = UpdatedPrice,
            Category = OriginalCategory
        };

        _productRepository.GetProductByIdAsync(
                Arg.Is<Guid>(id => id == ProductId),
                Arg.Any<CancellationToken>())
            .Returns(existingProduct);

        // Act
        Result<ProductModel> result = await _handler.ExecuteCommandAsync(command, CancellationToken.None);

        // Assert
        Assert.True(result.IsSuccess);
        Assert.NotNull(result.Value);
        Assert.Equal(UpdatedName, result.Value.Name);
        Assert.Equal(UpdatedPrice, result.Value.Price);
        Assert.Equal(OriginalCategory, result.Value.Category);
    }

    [Theory]
    [InlineData(ProductCategory.Tool, ProductCategory.Motor, true)]
    [InlineData(ProductCategory.Motor, ProductCategory.Tool, false)]
    public async Task ExecuteCommandAsync_WhenCategoryChanges_ShouldUpdateReviewFlag(
        ProductCategory from, ProductCategory to, bool needsReview)
    {
        // Arrange
        var existingProduct = new Product { Id = ProductId, Category = from, NeedsReview = !needsReview };

        _productRepository.GetProductByIdAsync(ProductId, Arg.Any<CancellationToken>())
            .Returns(existingProduct);

        var command = new UpdateProductCommand(ProductId, new UpdateProductRequestModel { Category = to });

        // Act
        await _handler.ExecuteCommandAsync(command, CancellationToken.None);

        // Assert
        Assert.Equal(needsReview, existingProduct.NeedsReview);
    }
}
