using FluentValidation;

namespace DroneBuilder.Application.Features.Support.ReplyToSupportConversation;

public class ReplyToSupportConversationCommandValidator : AbstractValidator<ReplyToSupportConversationCommand>
{
    public ReplyToSupportConversationCommandValidator()
    {
        RuleFor(x => x.Model.Text).ValidSupportMessage();
    }
}
