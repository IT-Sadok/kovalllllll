using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Options;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Events.SupportEvents;
using FluentResults;

namespace DroneBuilder.Application.Features.Support.EmailUnreadReplies;

public class EmailUnreadRepliesCommandHandler(
    ISupportRepository supportRepository,
    IOutboxEventService outboxService,
    MessageQueuesConfiguration queuesConfig)
    : ICommandHandler<EmailUnreadRepliesCommand>
{
    public async Task<Result> ExecuteCommandAsync(EmailUnreadRepliesCommand command,
        CancellationToken cancellationToken)
    {
        SupportConversation? conversation =
            await supportRepository.GetByIdAsync(command.ConversationId, cancellationToken);
        if (conversation is null)
        {
            return Result.Fail(new NotFoundError($"Conversation with id {command.ConversationId} not found."));
        }

        DateTime readUntil = conversation.CustomerReadAt ?? DateTime.MinValue;
        DateTime emailedUntil = conversation.RepliesEmailedUntil ?? DateTime.MinValue;

        ICollection<SupportMessage> messages = await supportRepository.GetLatestMessagesAsync(conversation.Id,
            SupportChatModel.MaxMessages, cancellationToken);
        List<SupportMessage> replies = messages
            .Where(m => m.FromAdmin && m.CreatedAt > readUntil && m.CreatedAt > emailedUntil)
            .ToList();
        if (replies.Count == 0)
        {
            return Result.Ok();
        }

        await outboxService.StoreEventAsync(
            new SupportRepliesUnreadEvent(conversation.Id, replies.Select(r => r.Id).ToList()),
            queuesConfig.UserQueue.Name, cancellationToken);

        conversation.RepliesEmailedUntil = replies[^1].CreatedAt;
        await supportRepository.SaveChangesAsync(cancellationToken);

        return Result.Ok();
    }
}

public record EmailUnreadRepliesCommand(Guid ConversationId);
