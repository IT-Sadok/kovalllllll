using DroneBuilder.Application.Common.Contexts;
using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using FluentResults;

namespace DroneBuilder.Application.Features.Reviews.GetMyReview;

public class GetMyReviewQueryHandler(
    IReviewRepository reviewRepository,
    IProductRepository productRepository,
    IUserContext userContext)
    : IQueryHandler<GetMyReviewQuery, MyReviewModel>
{
    public async Task<Result<MyReviewModel>> ExecuteAsync(GetMyReviewQuery query, CancellationToken cancellationToken)
    {
        Product? product = await productRepository.GetProductByIdAsync(query.ProductId, cancellationToken);
        if (product is null)
        {
            return Result.Fail(new NotFoundError($"Product with id {query.ProductId} not found."));
        }

        Review? review = await reviewRepository.GetUserReviewAsync(product, userContext.UserId, cancellationToken);
        bool canReview = review is not null ||
                         await reviewRepository.HasPurchasedAsync(product, userContext.UserId, cancellationToken);

        return Result.Ok(new MyReviewModel(canReview, review?.ToModel()));
    }
}

public record GetMyReviewQuery(Guid ProductId);
