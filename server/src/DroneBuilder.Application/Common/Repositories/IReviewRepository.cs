using DroneBuilder.Application.Common.Pagination;
using DroneBuilder.Application.Features.Reviews;
using DroneBuilder.Domain.Entities;

namespace DroneBuilder.Application.Common.Repositories;

public interface IReviewRepository
{
    Task<PagedResult<Review>> GetProductReviewsAsync(Product product, PaginationParams pagination,
        CancellationToken cancellationToken = default);

    Task<IReadOnlyDictionary<Guid, RatingSummary>> GetRatingsAsync(ICollection<Product> products,
        CancellationToken cancellationToken = default);

    Task<Review?> GetUserReviewAsync(Product product, Guid userId, CancellationToken cancellationToken = default);
    Task<bool> HasPurchasedAsync(Product product, Guid userId, CancellationToken cancellationToken = default);
    Task<Review?> GetByIdAsync(Guid reviewId, CancellationToken cancellationToken = default);
    Task AddAsync(Review review, CancellationToken cancellationToken = default);
    void Remove(Review review);
    Task SaveChangesAsync(CancellationToken cancellationToken = default);
}
