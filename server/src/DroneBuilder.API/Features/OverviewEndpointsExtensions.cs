using DroneBuilder.API.Common.Authorization;
using DroneBuilder.API.Common.Extensions;
using DroneBuilder.API.Common.Routes;
using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Features.Overview;
using DroneBuilder.Application.Features.Overview.GetOverview;
using FluentResults;

namespace DroneBuilder.API.Features;

public static class OverviewEndpointsExtensions
{
    public static IEndpointRouteBuilder MapOverviewEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapGet(ApiRoutes.Overview.Get,
                async (DateTimeOffset[] dayStarts, IMediator mediator, CancellationToken cancellationToken) =>
                {
                    List<DateTime> utcDayStarts = dayStarts.Select(dayStart => dayStart.UtcDateTime).ToList();
                    Result<OverviewModel> result = await mediator.ExecuteQueryAsync<GetOverviewQuery, OverviewModel>(
                        new GetOverviewQuery(utcDayStarts), cancellationToken);
                    return result.ToHttpResult();
                }).WithTags("Overview")
            .RequireAuthorization(PolicyNames.Admin);

        return app;
    }
}
