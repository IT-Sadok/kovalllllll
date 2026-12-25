using FluentResults;

namespace DroneBuilder.Infrastructure.MessageBroker.Handlers;

public static class EmailResultExtensions
{
    // The consumer retries an event only when its handler throws.
    public static void ThrowIfEmailFailed(this Result result)
    {
        if (result.IsFailed)
        {
            throw new InvalidOperationException(result.Errors[0].Message);
        }
    }
}
