using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Contexts;
using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using FluentResults;

namespace DroneBuilder.Application.Features.Support.AssignSupportConversation;

public class AssignSupportConversationCommandHandler(
    ISupportRepository supportRepository,
    ISupportNotifier notifier,
    IUserContext userContext)
    : ICommandHandler<AssignSupportConversationCommand>
{
    public async Task<Result> ExecuteCommandAsync(AssignSupportConversationCommand command,
        CancellationToken cancellationToken)
    {
        SupportConversation? conversation =
            await supportRepository.GetByIdAsync(command.ConversationId, cancellationToken);
        if (conversation is null)
        {
            return Result.Fail(new NotFoundError($"Conversation with id {command.ConversationId} not found."));
        }

        conversation.AssignedToId = userContext.UserId;
        await supportRepository.SaveChangesAsync(cancellationToken);
        await notifier.ConversationChangedAsync(conversation, cancellationToken);

        return Result.Ok();
    }
}

public record AssignSupportConversationCommand(Guid ConversationId);
