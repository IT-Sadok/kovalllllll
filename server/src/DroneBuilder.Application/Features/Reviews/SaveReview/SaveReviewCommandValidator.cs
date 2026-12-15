using FluentValidation;

namespace DroneBuilder.Application.Features.Reviews.SaveReview;

public class SaveReviewCommandValidator : AbstractValidator<SaveReviewCommand>
{
    public SaveReviewCommandValidator()
    {
        RuleFor(x => x.Model.Rating)
            .InclusiveBetween(1, 5).WithMessage("The rating must be from 1 to 5.");
        RuleFor(x => x.Model.Text)
            .MaximumLength(2000).WithMessage("The review can be at most 2000 characters.");
    }
}
