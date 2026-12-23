using DroneBuilder.Application.Common.Pagination;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Application.Features.Products;
using DroneBuilder.Application.Features.Products.GetProductById;
using DroneBuilder.Application.Features.Products.GetProducts;
using DroneBuilder.Application.Features.Reviews;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Entities.Components;
using FluentResults;
using NSubstitute;

namespace DroneBuilder.Application.Tests.Features.Products;

public class ProductVariantQueriesTests
{
    private readonly IProductRepository _productRepository = Substitute.For<IProductRepository>();
    private readonly IWarehouseRepository _warehouseRepository = Substitute.For<IWarehouseRepository>();
    private readonly IReviewRepository _reviewRepository = Substitute.For<IReviewRepository>();

    private static readonly Guid GroupId = Guid.NewGuid();

    private static Product Variant(string name, decimal price)
        => new() { Name = $"RDQ Badass 2 - {name}", VariantName = name, Price = price, GroupId = GroupId };

    [Fact]
    public async Task GetProductById_WhenProductIsInGroup_ShouldListSiblingVariantsInNaturalOrder()
    {
        // Arrange
        Product v2400 = Variant("2400Kv", 14.29m);
        Product v1400 = Variant("1400Kv", 14.29m);
        Product v1900 = Variant("1900Kv", 15.99m);

        _productRepository.GetProductByIdAsync(v1900.Id, Arg.Any<CancellationToken>()).Returns(v1900);
        _productRepository.GetGroupVariantsAsync(GroupId, Arg.Any<CancellationToken>()).Returns([v2400, v1400, v1900]);
        _productRepository.GetGroupSummariesAsync(Arg.Any<ICollection<Guid>>(), Arg.Any<CancellationToken>())
            .Returns([new ProductGroupSummary(GroupId, "RDQ Badass 2", 3, 14.29m, 15.99m, 7)]);
        _warehouseRepository.GetAllWarehouseItemsByProductIdsAsync(Arg.Any<ICollection<Guid>>(), Arg.Any<CancellationToken>())
            .Returns([new WarehouseItem { ProductId = v1400.Id, Quantity = 7 }]);

        var handler = new GetProductByIdQueryHandler(_productRepository, _warehouseRepository, _reviewRepository);

        // Act
        Result<ProductModel> result = await handler.ExecuteAsync(new GetProductByIdQuery(v1900.Id), CancellationToken.None);

        // Assert
        ProductGroupModel group = result.Value.Group!;
        Assert.Equal("RDQ Badass 2", group.Name);
        Assert.Equal(3, group.VariantCount);
        Assert.Equal((14.29m, 15.99m), (group.MinPrice, group.MaxPrice));
        Assert.Equal(["1400Kv", "1900Kv", "2400Kv"], group.Variants!.Select(v => v.VariantName));
        Assert.Equal(7, group.Variants![0].StockQuantity);
        Assert.Equal(0, group.Variants[2].StockQuantity);
    }

    [Fact]
    public async Task GetProductById_ShouldReturnAverageRatingAndReviewCount()
    {
        // Arrange
        var product = new Product { Name = "Frame" };
        _productRepository.GetProductByIdAsync(product.Id, Arg.Any<CancellationToken>()).Returns(product);
        _reviewRepository.GetRatingsAsync(Arg.Any<ICollection<Product>>(), Arg.Any<CancellationToken>())
            .Returns(new Dictionary<Guid, RatingSummary> { [product.Id] = new(4.5m, 2) });

        var handler = new GetProductByIdQueryHandler(_productRepository, _warehouseRepository, _reviewRepository);

        // Act
        Result<ProductModel> result = await handler.ExecuteAsync(new GetProductByIdQuery(product.Id), CancellationToken.None);

        // Assert
        Assert.Equal((4.5m, 2), (result.Value.AverageRating, result.Value.ReviewCount));
    }

    [Fact]
    public async Task GetProductById_WhenProductHasNoGroup_ShouldNotQueryVariants()
    {
        // Arrange
        var product = new Product { Name = "Frame" };
        _productRepository.GetProductByIdAsync(product.Id, Arg.Any<CancellationToken>()).Returns(product);

        var handler = new GetProductByIdQueryHandler(_productRepository, _warehouseRepository, _reviewRepository);

        // Act
        Result<ProductModel> result = await handler.ExecuteAsync(new GetProductByIdQuery(product.Id), CancellationToken.None);

        // Assert
        Assert.Null(result.Value.Group);
        await _productRepository.DidNotReceive().GetGroupVariantsAsync(Arg.Any<Guid>(), Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task GetProducts_WhenItemsBelongToGroups_ShouldAttachGroupSummaries()
    {
        // Arrange
        Product grouped = Variant("1400Kv", 14.29m);
        var single = new Product { Name = "Frame" };
        var filter = new ProductFilterModel { CollapseVariants = true };

        _productRepository.GetFilteredPagedProductsAsync(Arg.Any<PaginationParams>(), filter, null, Arg.Any<CancellationToken>())
            .Returns(new PagedResult<Product> { Items = [grouped, single], TotalCount = 2, Page = 1, PageSize = 20 });
        _productRepository.GetGroupSummariesAsync(
                Arg.Is<ICollection<Guid>>(ids => ids.Single() == GroupId), Arg.Any<CancellationToken>())
            .Returns([new ProductGroupSummary(GroupId, "RDQ Badass 2", 3, 14.29m, 15.99m, 12)]);
        _warehouseRepository.GetAllWarehouseItemsByProductIdsAsync(Arg.Any<ICollection<Guid>>(), Arg.Any<CancellationToken>())
            .Returns([]);

        var handler = new GetProductsQueryHandler(_productRepository, _warehouseRepository, _reviewRepository);

        // Act
        Result<PagedResult<ProductModel>> result =
            await handler.ExecuteAsync(new GetProductsQuery(new PaginationParams(1, 20), filter), CancellationToken.None);

        // Assert
        ProductModel first = result.Value.Items.First();
        Assert.Equal(3, first.Group!.VariantCount);
        Assert.Equal(12, first.Group.TotalStock);
        Assert.Null(first.Group.Variants);
        Assert.Null(result.Value.Items.Last().Group);
    }

    [Fact]
    public async Task GetProducts_ShouldAttachRatingsOnlyToReviewedProducts()
    {
        // Arrange
        var reviewed = new Product { Name = "Motor" };
        var unreviewed = new Product { Name = "Frame" };
        var filter = new ProductFilterModel();

        _productRepository.GetFilteredPagedProductsAsync(Arg.Any<PaginationParams>(), filter, null, Arg.Any<CancellationToken>())
            .Returns(new PagedResult<Product> { Items = [reviewed, unreviewed], TotalCount = 2, Page = 1, PageSize = 20 });
        _warehouseRepository.GetAllWarehouseItemsByProductIdsAsync(Arg.Any<ICollection<Guid>>(), Arg.Any<CancellationToken>())
            .Returns([]);
        _reviewRepository.GetRatingsAsync(Arg.Any<ICollection<Product>>(), Arg.Any<CancellationToken>())
            .Returns(new Dictionary<Guid, RatingSummary> { [reviewed.Id] = new(4.5m, 2), [unreviewed.Id] = default });

        var handler = new GetProductsQueryHandler(_productRepository, _warehouseRepository, _reviewRepository);

        // Act
        Result<PagedResult<ProductModel>> result =
            await handler.ExecuteAsync(new GetProductsQuery(new PaginationParams(1, 20), filter), CancellationToken.None);

        // Assert
        Assert.Equal([(4.5m, 2), (null, 0)], result.Value.Items.Select(i => (i.AverageRating, i.ReviewCount)));
    }

    [Fact]
    public async Task GetProducts_WhenCompatibleWithIsSet_ShouldLimitTheCategoryToCompatibleParts()
    {
        // Arrange
        var frame = new Product
        {
            Name = "Frame",
            Category = ProductCategory.Frame,
            Spec = new FrameSpec { MaxPropSizeInch = 5.1m, FcMountPatterns = [MountPattern.M20x20] }
        };
        var fits = new Product
        {
            Name = "20x20 stack",
            Category = ProductCategory.Stack,
            Spec = new StackSpec { MountPatterns = [MountPattern.M20x20], MinCells = 3, MaxCells = 6 }
        };
        var tooBig = new Product
        {
            Name = "30x30 stack",
            Category = ProductCategory.Stack,
            Spec = new StackSpec { MountPatterns = [MountPattern.M30_5x30_5], MinCells = 3, MaxCells = 6 }
        };
        var filter = new ProductFilterModel { Category = ProductCategory.Stack, CompatibleWith = [frame.Id] };

        _productRepository.GetProductsWithSpecsByIdsAsync(Arg.Any<ICollection<Guid>>(), Arg.Any<CancellationToken>())
            .Returns([frame]);
        _productRepository.GetCategoryProductsWithSpecsAsync(ProductCategory.Stack, Arg.Any<CancellationToken>())
            .Returns([fits, tooBig]);
        _productRepository.GetFilteredPagedProductsAsync(Arg.Any<PaginationParams>(), filter,
                Arg.Any<ICollection<Guid>?>(), Arg.Any<CancellationToken>())
            .Returns(new PagedResult<Product> { Items = [fits], TotalCount = 1, Page = 1, PageSize = 20 });
        _warehouseRepository.GetAllWarehouseItemsByProductIdsAsync(Arg.Any<ICollection<Guid>>(), Arg.Any<CancellationToken>())
            .Returns([]);

        var handler = new GetProductsQueryHandler(_productRepository, _warehouseRepository, _reviewRepository);

        // Act
        await handler.ExecuteAsync(new GetProductsQuery(new PaginationParams(1, 20), filter), CancellationToken.None);

        // Assert
        await _productRepository.Received(1).GetFilteredPagedProductsAsync(Arg.Any<PaginationParams>(), filter,
            Arg.Is<ICollection<Guid>?>(ids => ids != null && ids.SequenceEqual(new[] { fits.Id })),
            Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task GetProducts_WhenWorksWithIsSet_ShouldLimitTheCategoryToConfirmedParts()
    {
        // Arrange
        var motor = new Product
        {
            Name = "2207 motor",
            Category = ProductCategory.Motor,
            Spec = new MotorSpec { StatorSize = "2207", MountPattern = MountPattern.M16x16, MinCells = 4, MaxCells = 6, ShaftMm = 5m }
        };
        var fiveInch = new Product
        {
            Name = "5 inch prop",
            Category = ProductCategory.Propeller,
            Spec = new PropellerSpec { DiameterInch = 5m, HubSizesMm = [5m] }
        };
        var sevenInch = new Product
        {
            Name = "7 inch prop",
            Category = ProductCategory.Propeller,
            Spec = new PropellerSpec { DiameterInch = 7m, HubSizesMm = [5m] }
        };
        var filter = new ProductFilterModel { Category = ProductCategory.Propeller, WorksWith = motor.Id };

        _productRepository.GetProductsWithSpecsByIdsAsync(Arg.Any<ICollection<Guid>>(), Arg.Any<CancellationToken>())
            .Returns([motor]);
        _productRepository.GetCategoryProductsWithSpecsAsync(ProductCategory.Propeller, Arg.Any<CancellationToken>())
            .Returns([fiveInch, sevenInch]);
        _productRepository.GetFilteredPagedProductsAsync(Arg.Any<PaginationParams>(), filter,
                Arg.Any<ICollection<Guid>?>(), Arg.Any<CancellationToken>())
            .Returns(new PagedResult<Product> { Items = [fiveInch], TotalCount = 1, Page = 1, PageSize = 20 });
        _warehouseRepository.GetAllWarehouseItemsByProductIdsAsync(Arg.Any<ICollection<Guid>>(), Arg.Any<CancellationToken>())
            .Returns([]);

        var handler = new GetProductsQueryHandler(_productRepository, _warehouseRepository, _reviewRepository);

        // Act
        await handler.ExecuteAsync(new GetProductsQuery(new PaginationParams(1, 20), filter), CancellationToken.None);

        // Assert
        await _productRepository.Received(1).GetFilteredPagedProductsAsync(Arg.Any<PaginationParams>(), filter,
            Arg.Is<ICollection<Guid>?>(ids => ids != null && ids.SequenceEqual(new[] { fiveInch.Id })),
            Arg.Any<CancellationToken>());
    }

    [Fact]
    public async Task GetProducts_WhenMatchWithIsSet_ShouldKeepEveryPartAndMarkTheOnesThatFit()
    {
        // Arrange
        var frame = new Product
        {
            Name = "Frame",
            Category = ProductCategory.Frame,
            Spec = new FrameSpec { MaxPropSizeInch = 5.1m, FcMountPatterns = [MountPattern.M20x20] }
        };
        var fits = new Product
        {
            Name = "20x20 stack",
            Category = ProductCategory.Stack,
            Spec = new StackSpec { MountPatterns = [MountPattern.M20x20], MinCells = 3, MaxCells = 6 }
        };
        var tooBig = new Product
        {
            Name = "30x30 stack",
            Category = ProductCategory.Stack,
            Spec = new StackSpec { MountPatterns = [MountPattern.M30_5x30_5], MinCells = 3, MaxCells = 6 }
        };
        var filter = new ProductFilterModel { MatchWith = [frame.Id] };

        _productRepository.GetProductsWithSpecsByIdsAsync(Arg.Any<ICollection<Guid>>(), Arg.Any<CancellationToken>())
            .Returns([frame]);
        _productRepository.GetFilteredPagedProductsAsync(Arg.Any<PaginationParams>(), filter, null, Arg.Any<CancellationToken>())
            .Returns(new PagedResult<Product> { Items = [fits, tooBig], TotalCount = 2, Page = 1, PageSize = 20 });
        _warehouseRepository.GetAllWarehouseItemsByProductIdsAsync(Arg.Any<ICollection<Guid>>(), Arg.Any<CancellationToken>())
            .Returns([]);

        var handler = new GetProductsQueryHandler(_productRepository, _warehouseRepository, _reviewRepository);

        // Act
        Result<PagedResult<ProductModel>> result =
            await handler.ExecuteAsync(new GetProductsQuery(new PaginationParams(1, 20), filter), CancellationToken.None);

        // Assert
        Assert.Equal(["mountPatterns"], result.Value.Items.First().MatchedSpecs);
        Assert.Empty(result.Value.Items.Last().MatchedSpecs);
    }
}
