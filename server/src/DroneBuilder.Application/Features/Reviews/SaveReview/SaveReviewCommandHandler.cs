using DroneBuilder.Application.Common.Contexts;
using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using FluentResults;

namespace DroneBuilder.Application.Features.Reviews.SaveReview;

public class SaveReviewCommandHandler(
    IReviewRepository reviewRepository,
    IProductRepository productRepository,
    IUserContext userContext)
    : ICommandHandler<SaveReviewCommand, ReviewModel>
{
    public async Task<Result<ReviewModel>> ExecuteCommandAsync(SaveReviewCommand command,
        CancellationToken cancellationToken)
    {
        Product? product = await productRepository.GetProductByIdAsync(command.ProductId, cancellationToken);
        if (product is null)
        {
            return Result.Fail(new NotFoundError($"Product with id {command.ProductId} not found."));
        }

        Review? review = await reviewRepository.GetUserReviewAsync(product, userContext.UserId, cancellationToken);
        if (review is null)
        {
            if (!await reviewRepository.HasPurchasedAsync(product, userContext.UserId, cancellationToken))
            {
                return Result.Fail(new ForbiddenError("Only customers who received this product can review it."));
            }

            review = new Review { ProductId = product.Id, UserId = userContext.UserId };
            await reviewRepository.AddAsync(review, cancellationToken);
        }
        else
        {
            review.EditedAt = DateTime.UtcNow;
        }

        review.Rating = command.Model.Rating;
        review.Text = string.IsNullOrWhiteSpace(command.Model.Text) ? null : command.Model.Text.Trim();

        await reviewRepository.SaveChangesAsync(cancellationToken);

        return Result.Ok(review.ToModel(userContext.UserEmail));
    }
}

public record SaveReviewCommand(Guid ProductId, SaveReviewModel Model);
