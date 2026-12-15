using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using FluentResults;

namespace DroneBuilder.Application.Features.Support.MarkSupportConversationRead;

public class MarkSupportConversationReadCommandHandler(ISupportRepository supportRepository, ISupportNotifier notifier)
    : ICommandHandler<MarkSupportConversationReadCommand>
{
    public async Task<Result> ExecuteCommandAsync(MarkSupportConversationReadCommand command,
        CancellationToken cancellationToken)
    {
        SupportConversation? conversation =
            await supportRepository.GetByIdAsync(command.ConversationId, cancellationToken);
        if (conversation is null)
        {
            return Result.Fail(new NotFoundError($"Conversation with id {command.ConversationId} not found."));
        }

        conversation.AdminReadAt = DateTime.UtcNow;
        await supportRepository.SaveChangesAsync(cancellationToken);
        await notifier.ConversationChangedAsync(conversation, cancellationToken);

        return Result.Ok();
    }
}

public record MarkSupportConversationReadCommand(Guid ConversationId);
