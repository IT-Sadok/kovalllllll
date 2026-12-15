using DroneBuilder.Application.Common.Contexts;
using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using FluentResults;

namespace DroneBuilder.Application.Features.Reviews.DeleteReview;

public class DeleteReviewCommandHandler(IReviewRepository reviewRepository, IUserContext userContext)
    : ICommandHandler<DeleteReviewCommand>
{
    public async Task<Result> ExecuteCommandAsync(DeleteReviewCommand command, CancellationToken cancellationToken)
    {
        Review? review = await reviewRepository.GetByIdAsync(command.ReviewId, cancellationToken);
        if (review is null)
        {
            return Result.Fail(new NotFoundError($"Review with id {command.ReviewId} not found."));
        }

        if (review.UserId != userContext.UserId && !userContext.IsAdmin)
        {
            return Result.Fail(new ForbiddenError("You can delete only your own review."));
        }

        reviewRepository.Remove(review);
        await reviewRepository.SaveChangesAsync(cancellationToken);

        return Result.Ok();
    }
}

public record DeleteReviewCommand(Guid ReviewId);
