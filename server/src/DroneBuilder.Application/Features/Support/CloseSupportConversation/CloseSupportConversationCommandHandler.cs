using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Contexts;
using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using FluentResults;

namespace DroneBuilder.Application.Features.Support.CloseSupportConversation;

public class CloseSupportConversationCommandHandler(
    ISupportRepository supportRepository,
    ISupportNotifier notifier,
    IUserContext userContext)
    : ICommandHandler<CloseSupportConversationCommand>
{
    public async Task<Result> ExecuteCommandAsync(CloseSupportConversationCommand command,
        CancellationToken cancellationToken)
    {
        SupportConversation? conversation =
            await supportRepository.GetByIdAsync(command.ConversationId, cancellationToken);
        if (conversation is null)
        {
            return Result.Fail(new NotFoundError($"Conversation with id {command.ConversationId} not found."));
        }

        conversation.AssignedToId ??= userContext.UserId;
        conversation.ClosedById = userContext.UserId;
        conversation.IsClosed = true;
        conversation.AdminReadAt = DateTime.UtcNow;
        await supportRepository.SaveChangesAsync(cancellationToken);
        await notifier.ConversationChangedAsync(conversation, cancellationToken);

        return Result.Ok();
    }
}

public record CloseSupportConversationCommand(Guid ConversationId);
