using DroneBuilder.Application.Common.Options;
using FluentValidation;

namespace DroneBuilder.Application.Common.Validation.Validators;

public class OrderReservationOptionsValidator : AbstractValidator<OrderReservationOptions>
{
    public OrderReservationOptionsValidator()
    {
        RuleFor(x => x.TimeToLiveMinutes)
            .GreaterThan(0).WithMessage("Order reservation TimeToLiveMinutes must be greater than 0.");

        RuleFor(x => x.SweepIntervalMinutes)
            .GreaterThan(0).WithMessage("Order reservation SweepIntervalMinutes must be greater than 0.");

        RuleFor(x => x.SweepIntervalMinutes)
            .LessThanOrEqualTo(x => x.TimeToLiveMinutes)
            .WithMessage("Order reservation SweepIntervalMinutes must not exceed TimeToLiveMinutes.");
    }
}
