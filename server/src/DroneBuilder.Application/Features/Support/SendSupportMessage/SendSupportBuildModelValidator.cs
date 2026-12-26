using DroneBuilder.Application.Features.Builds;
using FluentValidation;

namespace DroneBuilder.Application.Features.Support.SendSupportMessage;

public class SendSupportBuildModelValidator : AbstractValidator<SendSupportBuildModel>
{
    public SendSupportBuildModelValidator()
    {
        RuleFor(x => x.Name)
            .MaximumLength(100).WithMessage("The build name can be at most 100 characters.");

        this.RuleForBuildItems(x => x.Items);
    }
}
