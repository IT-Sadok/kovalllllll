using DroneBuilder.Application.Common.Pagination;
using DroneBuilder.Application.Features.Warehouses;
using DroneBuilder.Domain.Entities;

namespace DroneBuilder.Application.Common.Repositories;

public interface IWarehouseRepository
{
    Task<Warehouse?> GetWarehouseAsync(CancellationToken cancellationToken = default);
    Task AddWarehouseItemAsync(WarehouseItem warehouseItem, CancellationToken cancellationToken = default);
    Task<WarehouseItem?> GetWarehouseItemByIdAsync(Guid warehouseItemId, CancellationToken cancellationToken = default);

    Task<WarehouseItem?>
        GetWarehouseItemByProductIdAsync(Guid productId, CancellationToken cancellationToken = default);

    Task<PagedResult<WarehouseItem>> GetWarehouseItemsAsync(
        PaginationParams pagination,
        StockLevel? level,
        string? search,
        CancellationToken cancellationToken = default);

    Task<ICollection<WarehouseItem>> GetAllWarehouseItemsByProductIdsAsync(ICollection<Guid> productIds,
        CancellationToken cancellationToken = default);

    Task<ICollection<WarehouseItem>> GetTrackedWarehouseItemsByProductIdsAsync(ICollection<Guid> productIds,
        CancellationToken cancellationToken = default);

    Task<ICollection<WarehouseItem>> GetTrackedWarehouseItemsByIdsAsync(IReadOnlyCollection<Guid> warehouseItemIds,
        CancellationToken cancellationToken = default);

    Task<int> CountItemsAsync(StockLevel level, CancellationToken cancellationToken = default);

    /// <summary>Parts per product in new and paid orders. A product without such orders is left out.</summary>
    Task<IReadOnlyDictionary<Guid, int>> GetQuantitiesInOrdersAsync(IReadOnlyCollection<Guid> productIds,
        CancellationToken cancellationToken = default);

    /// <summary>Changes of one item, newest first.</summary>
    Task<PagedResult<StockChange>> GetStockChangesAsync(Guid warehouseItemId, PaginationParams pagination,
        CancellationToken cancellationToken = default);

    Task SaveChangesAsync(CancellationToken cancellationToken = default);
}
