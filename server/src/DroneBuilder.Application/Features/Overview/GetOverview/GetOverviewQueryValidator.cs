using FluentValidation;

namespace DroneBuilder.Application.Features.Overview.GetOverview;

public class GetOverviewQueryValidator : AbstractValidator<GetOverviewQuery>
{
    public GetOverviewQueryValidator()
    {
        RuleFor(x => x.TimeZone)
            .Must(timeZone => !string.IsNullOrEmpty(timeZone) && TimeZoneInfo.TryFindSystemTimeZoneById(timeZone, out _))
            .WithMessage("Unknown time zone.");
    }
}
