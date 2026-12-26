using FluentValidation;

namespace DroneBuilder.Application.Features.Support.GetSupportConversations;

public class GetSupportConversationsQueryValidator : AbstractValidator<GetSupportConversationsQuery>
{
    public GetSupportConversationsQueryValidator()
    {
        RuleFor(x => x.Pagination.Page).GreaterThan(0).WithMessage("Page must be greater than 0.");
        RuleFor(x => x.Pagination.PageSize)
            .GreaterThan(0).WithMessage("PageSize must be greater than 0.")
            .LessThanOrEqualTo(100).WithMessage("PageSize must not exceed 100.");
        RuleFor(x => x.State).IsInEnum().WithMessage("Unknown conversation state.");
    }
}
