using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Pagination;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Application.Features.Builds.Compatibility;
using DroneBuilder.Application.Features.Reviews;
using DroneBuilder.Domain.Entities;
using FluentResults;
namespace DroneBuilder.Application.Features.Products.GetProducts;

public class GetProductsQueryHandler(
    IProductRepository productRepository,
    IWarehouseRepository warehouseRepository,
    IReviewRepository reviewRepository)
    : IQueryHandler<GetProductsQuery, PagedResult<ProductModel>>
{
    private const int QuadMotorCount = 4;

    public async Task<Result<PagedResult<ProductModel>>> ExecuteAsync(GetProductsQuery query,
        CancellationToken cancellationToken)
    {
        ICollection<Guid>? compatibleIds = null;
        if (query.Filter is { CompatibleWith.Length: > 0, Category: ProductCategory compatibleCategory })
        {
            bool kitsReplaceCamera = query.Filter.KitsReplaceCamera == true;
            compatibleIds = await FindCompatibleAsync(query.Filter.CompatibleWith, compatibleCategory, kitsReplaceCamera,
                cancellationToken);
        }
        else if (query.Filter is { WorksWith: Guid partId, Category: ProductCategory confirmedCategory })
        {
            compatibleIds = await FindConfirmedAsync(partId, confirmedCategory, cancellationToken);
        }

        PagedResult<Product> products = await productRepository.GetFilteredPagedProductsAsync(
            query.Pagination,
            query.Filter,
            compatibleIds,
            cancellationToken);

        List<ProductModel> mappedItems = products.Items.Select(x => x.ToModel()).ToList();

        var productIds = mappedItems.Select(i => i.Id).ToList();
        ICollection<WarehouseItem> warehouseItems = await warehouseRepository.GetAllWarehouseItemsByProductIdsAsync(productIds, cancellationToken);

        var stockMap = warehouseItems
            .GroupBy(wi => wi.ProductId)
            .ToDictionary(g => g.Key, g => g.Sum(wi => wi.Quantity));

        IReadOnlyDictionary<Guid, RatingSummary> ratings =
            await reviewRepository.GetRatingsAsync(products.Items.ToList(), cancellationToken);

        foreach (ProductModel item in mappedItems)
        {
            if (stockMap.TryGetValue(item.Id, out int quantity))
            {
                item.StockQuantity = quantity;
            }

            RatingSummary rating = ratings.GetValueOrDefault(item.Id);
            item.AverageRating = rating.Average;
            item.ReviewCount = rating.Count;
        }

        List<Guid> groupIds = mappedItems.Where(i => i.GroupId.HasValue).Select(i => i.GroupId!.Value).Distinct().ToList();
        if (groupIds.Count > 0)
        {
            Dictionary<Guid, ProductGroupSummary> groups =
                (await productRepository.GetGroupSummariesAsync(groupIds, cancellationToken)).ToDictionary(g => g.Id);

            foreach (ProductModel item in mappedItems.Where(i => i.GroupId.HasValue))
            {
                if (groups.TryGetValue(item.GroupId!.Value, out ProductGroupSummary? group))
                {
                    item.Group = group.ToModel();
                }
            }
        }

        if (query.Filter.MatchWith is { Length: > 0 } buildIds)
        {
            await AttachMatchedSpecsAsync(buildIds, products.Items, mappedItems, cancellationToken);
        }

        return Result.Ok(new PagedResult<ProductModel>
        {
            Items = mappedItems,
            TotalCount = products.TotalCount,
            Page = products.Page,
            PageSize = products.PageSize
        });
    }

    private async Task<ICollection<Guid>> FindCompatibleAsync(Guid[] selectedIds, ProductCategory category,
        bool kitsReplaceCamera, CancellationToken cancellationToken)
    {
        ICollection<Product> selected = await productRepository.GetProductsWithSpecsByIdsAsync(selectedIds, cancellationToken);
        ICollection<Product> candidates = await productRepository.GetCategoryProductsWithSpecsAsync(category, cancellationToken);

        return CompatiblePartFilter
            .Filter(selected.Select(ToBuildPart).ToList(), candidates.Select(ToBuildPart), kitsReplaceCamera)
            .ToList();
    }

    private async Task<ICollection<Guid>> FindConfirmedAsync(Guid partId, ProductCategory category,
        CancellationToken cancellationToken)
    {
        Product? part = (await productRepository.GetProductsWithSpecsByIdsAsync([partId], cancellationToken)).FirstOrDefault();
        if (part is null)
        {
            return [];
        }

        ICollection<Product> candidates = await productRepository.GetCategoryProductsWithSpecsAsync(category, cancellationToken);

        return ConfirmedPartFilter.Filter(ToBuildPart(part), candidates.Select(ToBuildPart)).ToList();
    }

    private async Task AttachMatchedSpecsAsync(Guid[] buildIds, IEnumerable<Product> products, List<ProductModel> items,
        CancellationToken cancellationToken)
    {
        List<BuildPart> build = (await productRepository.GetProductsWithSpecsByIdsAsync(buildIds, cancellationToken))
            .Select(ToBuildPart)
            .ToList();
        Dictionary<Guid, BuildPart> candidates = products.Select(ToBuildPart).ToDictionary(part => part.ProductId);

        foreach (ProductModel item in items)
        {
            item.MatchedSpecs = SpecMatcher.Match(build, candidates[item.Id]);
        }
    }

    private static BuildPart ToBuildPart(Product product)
        => new(product.Id, product.Name, product.Category, product.Spec, product.Price, product.WeightGrams,
            product.Category == ProductCategory.Motor ? QuadMotorCount : 1);
}

public record GetProductsQuery(PaginationParams Pagination, ProductFilterModel Filter);
