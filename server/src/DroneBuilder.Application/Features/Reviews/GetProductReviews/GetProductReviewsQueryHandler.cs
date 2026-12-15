using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Pagination;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using FluentResults;

namespace DroneBuilder.Application.Features.Reviews.GetProductReviews;

public class GetProductReviewsQueryHandler(IReviewRepository reviewRepository, IProductRepository productRepository)
    : IQueryHandler<GetProductReviewsQuery, PagedResult<ReviewModel>>
{
    public async Task<Result<PagedResult<ReviewModel>>> ExecuteAsync(GetProductReviewsQuery query,
        CancellationToken cancellationToken)
    {
        Product? product = await productRepository.GetProductByIdAsync(query.ProductId, cancellationToken);
        if (product is null)
        {
            return Result.Fail(new NotFoundError($"Product with id {query.ProductId} not found."));
        }

        PagedResult<Review> reviews =
            await reviewRepository.GetProductReviewsAsync(product, query.Pagination, cancellationToken);

        return Result.Ok(new PagedResult<ReviewModel>
        {
            Items = reviews.Items.Select(r => r.ToModel()).ToList(),
            TotalCount = reviews.TotalCount,
            Page = reviews.Page,
            PageSize = reviews.PageSize
        });
    }
}

public record GetProductReviewsQuery(Guid ProductId, PaginationParams Pagination);
