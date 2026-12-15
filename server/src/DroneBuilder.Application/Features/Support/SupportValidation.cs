using FluentValidation;

namespace DroneBuilder.Application.Features.Support;

public static class SupportValidation
{
    private const int MaxMessageLength = 2000;

    public static IRuleBuilderOptions<T, string> ValidSupportMessage<T>(this IRuleBuilder<T, string> rule)
        => rule
            .NotEmpty().WithMessage("Write a message first.")
            .MaximumLength(MaxMessageLength)
            .WithMessage($"The message can be at most {MaxMessageLength} characters.");
}
