using FluentValidation;

namespace DroneBuilder.Application.Features.Orders.UpdateOrderTracking;

public class UpdateOrderTrackingCommandValidator : AbstractValidator<UpdateOrderTrackingCommand>
{
    public UpdateOrderTrackingCommandValidator()
    {
        RuleFor(x => x.OrderId).NotEmpty().WithMessage("OrderId is required.");
        RuleFor(x => x.Tracking).NotNull().WithMessage("Tracking is required.").SetValidator(new TrackingModelValidator());
    }
}
