using DroneBuilder.Domain.Entities;
using FluentValidation;

namespace DroneBuilder.Application.Features.Orders.UpdateOrderStatus;

public class UpdateOrderStatusCommandValidator : AbstractValidator<UpdateOrderStatusCommand>
{
    public UpdateOrderStatusCommandValidator()
    {
        RuleFor(x => x.OrderId).NotEmpty().WithMessage("OrderId is required.");
        RuleFor(x => x.NewStatus).IsInEnum().WithMessage("Invalid status.");
        RuleFor(x => x.Tracking)
            .Null().When(x => x.NewStatus != Status.Sent)
            .WithMessage("Tracking can be set only when the order is sent.");
        RuleFor(x => x.Tracking!).SetValidator(new TrackingModelValidator()).When(x => x.Tracking is not null);
    }
}

