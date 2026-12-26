using DroneBuilder.Application.Common.Options;
using FluentValidation;

namespace DroneBuilder.Application.Common.Validation.Validators;

public class SupportEmailOptionsValidator : AbstractValidator<SupportEmailOptions>
{
    public SupportEmailOptionsValidator()
    {
        RuleFor(x => x.ReplyDelayMinutes)
            .GreaterThan(0).WithMessage("Support email ReplyDelayMinutes must be greater than 0.");

        RuleFor(x => x.SweepIntervalMinutes)
            .GreaterThan(0).WithMessage("Support email SweepIntervalMinutes must be greater than 0.");
    }
}
