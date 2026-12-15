using DroneBuilder.Application.Common.Pagination;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Application.Features.Reviews;
using DroneBuilder.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace DroneBuilder.Infrastructure.Repositories;

public class ReviewRepository(ApplicationDbContext dbContext) : IReviewRepository
{
    public async Task<PagedResult<Review>> GetProductReviewsAsync(Product product, PaginationParams pagination,
        CancellationToken cancellationToken = default)
    {
        IQueryable<Review> query = ReviewsOf(product).AsNoTracking();

        int totalCount = await query.CountAsync(cancellationToken);

        List<Review> items = await query
            .Include(r => r.User)
            .OrderByDescending(r => r.CreatedAt)
            .ThenBy(r => r.Id)
            .Skip((pagination.Page - 1) * pagination.PageSize)
            .Take(pagination.PageSize)
            .ToListAsync(cancellationToken);

        return new PagedResult<Review>
        {
            Items = items,
            TotalCount = totalCount,
            Page = pagination.Page,
            PageSize = pagination.PageSize
        };
    }

    public async Task<RatingSummary> GetRatingAsync(Product product, CancellationToken cancellationToken = default)
    {
        return await ReviewsOf(product)
            .GroupBy(_ => 1)
            .Select(g => new RatingSummary(g.Average(r => (decimal)r.Rating), g.Count()))
            .SingleOrDefaultAsync(cancellationToken);
    }

    public async Task<Review?> GetUserReviewAsync(Product product, Guid userId,
        CancellationToken cancellationToken = default)
    {
        return await ReviewsOf(product)
            .Include(r => r.User)
            .OrderBy(r => r.CreatedAt)
            .FirstOrDefaultAsync(r => r.UserId == userId, cancellationToken);
    }

    public async Task<bool> HasPurchasedAsync(Product product, Guid userId,
        CancellationToken cancellationToken = default)
    {
        return await dbContext.OrderItems.AnyAsync(
            i => i.Order!.UserId == userId && i.Order.Status == Status.Completed &&
                 (i.ProductId == product.Id || (product.GroupId != null && i.Product!.GroupId == product.GroupId)),
            cancellationToken);
    }

    public async Task<Review?> GetByIdAsync(Guid reviewId, CancellationToken cancellationToken = default)
    {
        return await dbContext.Reviews.FirstOrDefaultAsync(r => r.Id == reviewId, cancellationToken);
    }

    public async Task AddAsync(Review review, CancellationToken cancellationToken = default)
    {
        await dbContext.Reviews.AddAsync(review, cancellationToken);
    }

    public void Remove(Review review)
    {
        dbContext.Reviews.Remove(review);
    }

    public async Task SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        await dbContext.SaveChangesAsync(cancellationToken);
    }

    private IQueryable<Review> ReviewsOf(Product product)
    {
        return dbContext.Reviews.Where(r =>
            r.ProductId == product.Id || (product.GroupId != null && r.Product!.GroupId == product.GroupId));
    }
}
