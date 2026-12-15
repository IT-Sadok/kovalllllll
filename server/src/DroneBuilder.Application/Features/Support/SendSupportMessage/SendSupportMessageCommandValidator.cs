using FluentValidation;

namespace DroneBuilder.Application.Features.Support.SendSupportMessage;

public class SendSupportMessageCommandValidator : AbstractValidator<SendSupportMessageCommand>
{
    public SendSupportMessageCommandValidator()
    {
        RuleFor(x => x.Model.Text).ValidSupportMessage();
    }
}
