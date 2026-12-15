using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using FluentResults;

namespace DroneBuilder.Application.Features.Support.ReplyToSupportConversation;

public class ReplyToSupportConversationCommandHandler(ISupportRepository supportRepository, ISupportNotifier notifier)
    : ICommandHandler<ReplyToSupportConversationCommand, SupportMessageModel>
{
    public async Task<Result<SupportMessageModel>> ExecuteCommandAsync(ReplyToSupportConversationCommand command,
        CancellationToken cancellationToken)
    {
        SupportConversation? conversation =
            await supportRepository.GetByIdAsync(command.ConversationId, cancellationToken);
        if (conversation is null)
        {
            return Result.Fail(new NotFoundError($"Conversation with id {command.ConversationId} not found."));
        }

        var message = new SupportMessage
        {
            ConversationId = conversation.Id,
            FromAdmin = true,
            Text = command.Model.Text.Trim()
        };
        await supportRepository.AddMessageAsync(message, cancellationToken);

        conversation.IsClosed = false;
        conversation.LastMessageAt = message.CreatedAt;
        await supportRepository.SaveChangesAsync(cancellationToken);

        await notifier.MessageSentAsync(conversation, message, conversation.User?.Email ?? string.Empty,
            cancellationToken);

        return Result.Ok(message.ToModel());
    }
}

public record ReplyToSupportConversationCommand(Guid ConversationId, ReplySupportMessageModel Model);
