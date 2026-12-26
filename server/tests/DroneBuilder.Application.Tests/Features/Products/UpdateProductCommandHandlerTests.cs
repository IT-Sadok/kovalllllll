using DroneBuilder.Application.Common.Abstractions;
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

        IUnitOfWork unitOfWork = Substitute.For<IUnitOfWork>();
        unitOfWork.BeginTransactionAsync(Arg.Any<CancellationToken>()).Returns(Substitute.For<ITransaction>());

        _handler = new UpdateProductCommandHandler(_productRepository, unitOfWork);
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
    public async Task ExecuteCommandAsync_WhenSpecDoesNotFitCategory_ShouldReturnBadRequest()
    {
        // Arrange
        var existingProduct = new Product { Id = ProductId, Category = ProductCategory.Motor };

        _productRepository.GetProductByIdAsync(ProductId, Arg.Any<CancellationToken>())
            .Returns(existingProduct);

        var command = new UpdateProductCommand(ProductId,
            new UpdateProductRequestModel { Spec = new CameraSpecModel(VideoSystem.Analog, 19) });

        // Act
        Result<ProductModel> result = await _handler.ExecuteCommandAsync(command, CancellationToken.None);

        // Assert
        Assert.True(result.HasError<BadRequestError>());
        Assert.Null(existingProduct.Spec);
        await _productRepository.DidNotReceive().SaveChangesAsync(Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenCategoryNoLongerFitsSpec_ShouldRemoveSpecAndFlagForReview()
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
        Assert.True(result.IsSuccess);
        Assert.Null(existingProduct.Spec);
        Assert.True(existingProduct.NeedsReview);
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenSpecIsReplaced_ShouldDeleteOldSpecBeforeAddingNew()
    {
        // Arrange
        var existingProduct = new Product
        {
            Id = ProductId,
            Category = ProductCategory.Motor,
            NeedsReview = true,
            Spec = new MotorSpec { ProductId = ProductId, Kv = 1700 }
        };
        var specsAtSave = new List<ComponentSpec?>();

        _productRepository.GetProductByIdAsync(ProductId, Arg.Any<CancellationToken>())
            .Returns(existingProduct);
        _productRepository.When(r => r.SaveChangesAsync(Arg.Any<CancellationToken>()))
            .Do(_ => specsAtSave.Add(existingProduct.Spec));

        var command = new UpdateProductCommand(ProductId, new UpdateProductRequestModel
        {
            Spec = new MotorSpecModel("2207", 1950, MountPattern.M16x16, 6, 6, 45m, 5m)
        });

        // Act
        await _handler.ExecuteCommandAsync(command, CancellationToken.None);

        // Assert
        Assert.Equal(2, specsAtSave.Count);
        Assert.Null(specsAtSave[0]);
        Assert.Equal(1950, Assert.IsType<MotorSpec>(specsAtSave[1]).Kv);
        Assert.False(existingProduct.NeedsReview);
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenAttributesProvided_ShouldReplaceThemInGivenOrder()
    {
        // Arrange
        var existingProduct = new Product
        {
            Id = ProductId,
            Attributes = [new ProductAttribute { Name = "Old", Value = "1" }]
        };

        _productRepository.GetProductByIdAsync(ProductId, Arg.Any<CancellationToken>())
            .Returns(existingProduct);

        var command = new UpdateProductCommand(ProductId, new UpdateProductRequestModel
        {
            Attributes = [new ProductAttributeModel(" Wheelbase ", "226 mm"), new ProductAttributeModel("Material", "Carbon")]
        });

        // Act
        await _handler.ExecuteCommandAsync(command, CancellationToken.None);

        // Assert
        Assert.Equal(["Wheelbase", "Material"], existingProduct.Attributes.OrderBy(a => a.SortOrder).Select(a => a.Name));
    }

    [Fact]
    public async Task ExecuteCommandAsync_WhenProductIsImported_ShouldRememberOnlyChangedValues()
    {
        // Arrange
        var existingProduct = new Product { Id = ProductId, ExternalId = "701", Name = OriginalName, Price = 19.49m };

        _productRepository.GetProductByIdAsync(ProductId, Arg.Any<CancellationToken>())
            .Returns(existingProduct);

        var command = new UpdateProductCommand(ProductId,
            new UpdateProductRequestModel { Name = OriginalName, Price = 17.99m });

        // Act
        await _handler.ExecuteCommandAsync(command, CancellationToken.None);

        // Assert
        ProductEdit edit = Assert.Single(existingProduct.Edits);
        Assert.Equal("price", edit.Field);
        Assert.Equal("19.49", edit.ImportedValue);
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
