using DroneBuilder.Application.Common.Pagination;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Application.Features.Warehouses;
using DroneBuilder.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace DroneBuilder.Infrastructure.Repositories;

public class WarehouseRepository(ApplicationDbContext dbContext) : IWarehouseRepository
{
    private static readonly Status[] UnsentStatuses = [Status.New, Status.Paid];

    public async Task<Warehouse?> GetWarehouseAsync(CancellationToken cancellationToken = default)
    {
        return await dbContext.Warehouses
            .FirstOrDefaultAsync(cancellationToken);
    }

    public async Task AddWarehouseItemAsync(WarehouseItem warehouseItem, CancellationToken cancellationToken = default)
    {
        await dbContext.WarehouseItems.AddAsync(warehouseItem, cancellationToken);
    }

    public async Task<WarehouseItem?> GetWarehouseItemByIdAsync(Guid warehouseItemId,
        CancellationToken cancellationToken = default)
    {
        return await dbContext.WarehouseItems
            .Include(wi => wi.Product)
            .FirstOrDefaultAsync(wi => wi.Id == warehouseItemId, cancellationToken);
    }

    public async Task<WarehouseItem?> GetWarehouseItemByProductIdAsync(Guid productId,
        CancellationToken cancellationToken = default)
    {
        return await dbContext.WarehouseItems
            .Include(wi => wi.Product)
            .FirstOrDefaultAsync(wi => wi.ProductId == productId, cancellationToken);
    }

    public async Task<PagedResult<WarehouseItem>> GetWarehouseItemsAsync(PaginationParams pagination,
        StockLevel? level,
        string? search,
        CancellationToken cancellationToken = default)
    {
        IQueryable<WarehouseItem> filtered = GetListedItems(level);

        if (!string.IsNullOrEmpty(search))
        {
            string lowerSearch = search.ToLower();
            filtered = filtered.Where(wi => wi.Product!.Name.ToLower().Contains(lowerSearch));
        }

        IOrderedQueryable<WarehouseItem> query = filtered
            .AsNoTracking()
            .Include(wi => wi.Product)
                .ThenInclude(p => p!.Images)
            .OrderBy(wi => wi.Product!.Name)
            .ThenBy(wi => wi.Id);

        int totalCount = await query.CountAsync(cancellationToken);

        List<WarehouseItem> items = await query
            .Skip((pagination.Page - 1) * pagination.PageSize)
            .Take(pagination.PageSize)
            .ToListAsync(cancellationToken);

        return new PagedResult<WarehouseItem>
        {
            Items = items,
            TotalCount = totalCount,
            Page = pagination.Page,
            PageSize = pagination.PageSize
        };
    }

    public async Task<ICollection<WarehouseItem>> GetAllWarehouseItemsByProductIdsAsync(ICollection<Guid> productIds,
        CancellationToken cancellationToken = default)
    {
        return await dbContext.WarehouseItems
            .AsNoTracking()
            .Where(wi => productIds.Contains(wi.ProductId))
            .ToListAsync(cancellationToken);
    }

    public async Task<ICollection<WarehouseItem>> GetTrackedWarehouseItemsByIdsAsync(
        IReadOnlyCollection<Guid> warehouseItemIds,
        CancellationToken cancellationToken = default)
    {
        return await dbContext.WarehouseItems
            .Include(wi => wi.Product)
            .Where(wi => warehouseItemIds.Contains(wi.Id) && !wi.Product!.IsDeleted)
            .ToListAsync(cancellationToken);
    }

    public async Task<int> CountItemsAsync(StockLevel level, CancellationToken cancellationToken = default)
    {
        return await GetListedItems(level).CountAsync(cancellationToken);
    }

    public async Task<IReadOnlyDictionary<Guid, int>> GetQuantitiesInOrdersAsync(IReadOnlyCollection<Guid> productIds,
        CancellationToken cancellationToken = default)
    {
        return await dbContext.OrderItems
            .Where(oi => productIds.Contains(oi.ProductId) && UnsentStatuses.Contains(oi.Order!.Status))
            .GroupBy(oi => oi.ProductId)
            .Select(g => new { ProductId = g.Key, Quantity = g.Sum(oi => oi.Quantity) })
            .ToDictionaryAsync(x => x.ProductId, x => x.Quantity, cancellationToken);
    }

    public async Task<PagedResult<StockChange>> GetStockChangesAsync(Guid warehouseItemId, PaginationParams pagination,
        CancellationToken cancellationToken = default)
    {
        IQueryable<StockChange> query = dbContext.StockChanges
            .AsNoTracking()
            .Where(sc => sc.WarehouseItemId == warehouseItemId);

        int totalCount = await query.CountAsync(cancellationToken);

        List<StockChange> items = await query
            .Include(sc => sc.Order)
            .Include(sc => sc.Admin)
            .OrderByDescending(sc => sc.CreatedAt)
            .ThenBy(sc => sc.Id)
            .Skip((pagination.Page - 1) * pagination.PageSize)
            .Take(pagination.PageSize)
            .ToListAsync(cancellationToken);

        return new PagedResult<StockChange>
        {
            Items = items,
            TotalCount = totalCount,
            Page = pagination.Page,
            PageSize = pagination.PageSize
        };
    }

    public async Task<ICollection<WarehouseItem>> GetTrackedWarehouseItemsByProductIdsAsync(ICollection<Guid> productIds,
        CancellationToken cancellationToken = default)
    {
        return await dbContext.WarehouseItems
            .Where(wi => productIds.Contains(wi.ProductId))
            .ToListAsync(cancellationToken);
    }

    public async Task SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        await dbContext.SaveChangesAsync(cancellationToken);
    }

    private IQueryable<WarehouseItem> GetListedItems(StockLevel? level)
    {
        IQueryable<WarehouseItem> items = dbContext.WarehouseItems.Where(wi => !wi.Product!.IsDeleted);

        return level switch
        {
            StockLevel.Out => items.Where(wi => wi.Quantity == 0),
            StockLevel.Low => items.Where(wi => wi.Quantity > 0 && wi.Quantity <= StockLevels.LowMaximum),
            _ => items
        };
    }
}
