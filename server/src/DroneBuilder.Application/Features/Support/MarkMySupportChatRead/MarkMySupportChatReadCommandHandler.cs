using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Contexts;
using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using FluentResults;

namespace DroneBuilder.Application.Features.Support.MarkMySupportChatRead;

public class MarkMySupportChatReadCommandHandler(
    ISupportRepository supportRepository,
    ISupportNotifier notifier,
    IUserContext userContext)
    : ICommandHandler<MarkMySupportChatReadCommand>
{
    public async Task<Result> ExecuteCommandAsync(MarkMySupportChatReadCommand command,
        CancellationToken cancellationToken)
    {
        SupportConversation? conversation =
            await supportRepository.GetByUserIdAsync(userContext.UserId, cancellationToken);
        if (conversation is null)
        {
            return Result.Ok();
        }

        conversation.CustomerReadAt = DateTime.UtcNow;
        await supportRepository.SaveChangesAsync(cancellationToken);
        await notifier.ConversationChangedAsync(conversation, cancellationToken);

        return Result.Ok();
    }
}

public record MarkMySupportChatReadCommand;
