using FluentValidation;

namespace DroneBuilder.Application.Features.Overview.GetOverview;

public class GetOverviewQueryValidator : AbstractValidator<GetOverviewQuery>
{
    private const int MaxDays = 31;

    public GetOverviewQueryValidator()
    {
        RuleFor(x => x.DayStarts.Count)
            .InclusiveBetween(1, MaxDays).WithMessage($"Send between 1 and {MaxDays} day starts.");
        RuleFor(x => x.DayStarts)
            .Must(dayStarts => dayStarts.SequenceEqual(dayStarts.Order())).WithMessage("Day starts must go from oldest to newest.");
    }
}
