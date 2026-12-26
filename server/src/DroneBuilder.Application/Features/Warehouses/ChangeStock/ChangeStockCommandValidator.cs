using DroneBuilder.Domain.Entities;
using FluentValidation;

namespace DroneBuilder.Application.Features.Warehouses.ChangeStock;

public class ChangeStockCommandValidator : AbstractValidator<ChangeStockCommand>
{
    public const int MaxItems = 100;
    public const int MaxChange = 10_000;

    private static readonly StockChangeReason[] AdminReasons =
        [StockChangeReason.Delivery, StockChangeReason.Correction, StockChangeReason.DamagedOrLost];

    public ChangeStockCommandValidator()
    {
        RuleFor(x => x.WarehouseItemIds)
            .Cascade(CascadeMode.Stop)
            .NotEmpty().WithMessage("Select at least one product.")
            .Must(ids => ids.Count <= MaxItems).WithMessage($"Select up to {MaxItems} products.")
            .Must(ids => ids.Distinct().Count() == ids.Count).WithMessage("Each product can be selected once.");

        RuleFor(x => x.Change)
            .NotEqual(0).WithMessage("The quantity has not changed.")
            .InclusiveBetween(-MaxChange, MaxChange)
            .WithMessage($"One change must not exceed {MaxChange} pcs.");

        RuleFor(x => x.Reason)
            .Must(reason => AdminReasons.Contains(reason)).WithMessage("Unknown reason.");

        RuleFor(x => x.Change)
            .GreaterThan(0).When(x => x.Reason == StockChangeReason.Delivery)
            .WithMessage("A delivery can only add parts.");

        RuleFor(x => x.Change)
            .LessThan(0).When(x => x.Reason == StockChangeReason.DamagedOrLost)
            .WithMessage("Damaged or lost parts can only be taken away.");
    }
}
