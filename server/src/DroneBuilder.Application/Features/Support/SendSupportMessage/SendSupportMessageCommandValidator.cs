using FluentValidation;

namespace DroneBuilder.Application.Features.Support.SendSupportMessage;

public class SendSupportMessageCommandValidator : AbstractValidator<SendSupportMessageCommand>
{
    public SendSupportMessageCommandValidator()
    {
        RuleFor(x => x.Model.Text).ValidSupportMessage();
        RuleFor(x => x.Model)
            .Must(HaveAtMostOneAttachment).WithMessage("Attach one thing at a time: a build, an order or a product.");
        RuleFor(x => x.Model.Build!)
            .SetValidator(new SendSupportBuildModelValidator())
            .When(x => x.Model.Build is not null);
    }

    private static bool HaveAtMostOneAttachment(SendSupportMessageModel model)
    {
        object?[] attachments = [model.ProductId, model.OrderId, model.Build];
        return attachments.Count(attachment => attachment is not null) <= 1;
    }
}
