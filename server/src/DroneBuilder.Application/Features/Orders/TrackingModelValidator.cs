using FluentValidation;

namespace DroneBuilder.Application.Features.Orders;

public class TrackingModelValidator : AbstractValidator<TrackingModel>
{
    public const int CarrierMaxLength = 50;
    public const int TrackingNumberMaxLength = 100;

    public TrackingModelValidator()
    {
        RuleFor(x => x.Carrier)
            .MaximumLength(CarrierMaxLength).WithMessage($"Carrier must not exceed {CarrierMaxLength} characters.");
        RuleFor(x => x.TrackingNumber)
            .MaximumLength(TrackingNumberMaxLength)
            .WithMessage($"Tracking number must not exceed {TrackingNumberMaxLength} characters.");
        RuleFor(x => x)
            .Must(x => string.IsNullOrWhiteSpace(x.Carrier) == string.IsNullOrWhiteSpace(x.TrackingNumber))
            .WithMessage("Enter both the carrier and the tracking number, or leave both empty.");
    }
}
