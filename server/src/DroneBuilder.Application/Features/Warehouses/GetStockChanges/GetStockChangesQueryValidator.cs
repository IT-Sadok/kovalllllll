using FluentValidation;

namespace DroneBuilder.Application.Features.Warehouses.GetStockChanges;

public class GetStockChangesQueryValidator : AbstractValidator<GetStockChangesQuery>
{
    public GetStockChangesQueryValidator()
    {
        RuleFor(x => x.WarehouseItemId).NotEmpty().WithMessage("Warehouse item ID is required.");
        RuleFor(x => x.Pagination.Page).GreaterThan(0).WithMessage("Page must be greater than 0.");
        RuleFor(x => x.Pagination.PageSize)
            .InclusiveBetween(1, 100).WithMessage("PageSize must be between 1 and 100.");
    }
}
