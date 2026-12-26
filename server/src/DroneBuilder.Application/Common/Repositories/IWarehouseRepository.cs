using DroneBuilder.Application.Common.Pagination;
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
        CancellationToken cancellationToken = default);

    Task<ICollection<WarehouseItem>> GetAllWarehouseItemsByProductIdsAsync(ICollection<Guid> productIds,
        CancellationToken cancellationToken = default);

    Task<ICollection<WarehouseItem>> GetTrackedWarehouseItemsByProductIdsAsync(ICollection<Guid> productIds,
        CancellationToken cancellationToken = default);

    Task<ICollection<WarehouseItem>> GetEmptyWarehouseItemsAsync(CancellationToken cancellationToken = default);
    Task<int> CountEmptyItemsAsync(CancellationToken cancellationToken = default);

    Task SaveChangesAsync(CancellationToken cancellationToken = default);
}
