using DroneBuilder.API.Common.Extensions;
using DroneBuilder.API.Common.Routes;
using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Pagination;
using DroneBuilder.Application.Features.Reviews;
using DroneBuilder.Application.Features.Reviews.DeleteReview;
using DroneBuilder.Application.Features.Reviews.GetMyReview;
using DroneBuilder.Application.Features.Reviews.GetProductReviews;
using DroneBuilder.Application.Features.Reviews.SaveReview;
using FluentResults;

namespace DroneBuilder.API.Features;

public static class ReviewEndpointsExtensions
{
    public static IEndpointRouteBuilder MapReviewEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet(ApiRoutes.Reviews.GetByProduct,
                async (Guid productId, [AsParameters] PaginationParams pagination, IMediator mediator,
                    CancellationToken cancellationToken) =>
                {
                    Result<PagedResult<ReviewModel>> result =
                        await mediator.ExecuteQueryAsync<GetProductReviewsQuery, PagedResult<ReviewModel>>(
                            new GetProductReviewsQuery(productId, pagination), cancellationToken);
                    return result.ToHttpResult();
                }).WithTags("Reviews");

        app.MapGet(ApiRoutes.Reviews.Mine,
                async (Guid productId, IMediator mediator, CancellationToken cancellationToken) =>
                {
                    Result<MyReviewModel> result =
                        await mediator.ExecuteQueryAsync<GetMyReviewQuery, MyReviewModel>(
                            new GetMyReviewQuery(productId), cancellationToken);
                    return result.ToHttpResult();
                }).WithTags("Reviews")
            .RequireAuthorization();

        app.MapPut(ApiRoutes.Reviews.Mine,
                async (Guid productId, SaveReviewModel model, IMediator mediator, CancellationToken cancellationToken) =>
                {
                    Result<ReviewModel> result =
                        await mediator.ExecuteCommandAsync<SaveReviewCommand, ReviewModel>(
                            new SaveReviewCommand(productId, model), cancellationToken);
                    return result.ToHttpResult();
                }).WithTags("Reviews")
            .RequireAuthorization();

        app.MapDelete(ApiRoutes.Reviews.Delete,
                async (Guid reviewId, IMediator mediator, CancellationToken cancellationToken) =>
                {
                    Result result =
                        await mediator.ExecuteCommandAsync(new DeleteReviewCommand(reviewId), cancellationToken);
                    return result.ToHttpResult();
                }).WithTags("Reviews")
            .RequireAuthorization();

        return app;
    }
}
