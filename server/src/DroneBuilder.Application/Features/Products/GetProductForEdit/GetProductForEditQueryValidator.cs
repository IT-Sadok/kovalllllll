using FluentValidation;

namespace DroneBuilder.Application.Features.Products.GetProductForEdit;

public class GetProductForEditQueryValidator : AbstractValidator<GetProductForEditQuery>
{
    public GetProductForEditQueryValidator()
    {
        RuleFor(x => x.ProductId).NotEmpty().WithMessage("ProductId is required.");
    }
}
