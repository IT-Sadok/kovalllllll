using System.Text.Json;
using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Application.Features.Support;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Events.SupportEvents;
using DroneBuilder.Infrastructure.Common;
using FluentResults;
using Microsoft.Extensions.Logging;

namespace DroneBuilder.Infrastructure.MessageBroker.Handlers.SupportHandlers;

public class SupportRepliesUnreadEventHandler(
    ISupportRepository supportRepository,
    IEmailSender emailSender,
    ILogger<SupportRepliesUnreadEventHandler> logger) : IEventHandler
{
    public string EventType => typeof(SupportRepliesUnreadEvent).FullName!;

    public async Task HandleAsync(string json, CancellationToken cancellationToken = default)
    {
        SupportRepliesUnreadEvent? @event =
            JsonSerializer.Deserialize<SupportRepliesUnreadEvent>(json, JsonSettings.JsonSerializerOptions);
        if (@event == null)
        {
            logger.LogWarning("Invalid SupportRepliesUnreadEvent");
            return;
        }

        SupportConversation? conversation =
            await supportRepository.GetByIdAsync(@event.ConversationId, cancellationToken);
        if (conversation?.User?.Email is null)
        {
            logger.LogWarning("Support reply email skipped: conversation {ConversationId} has no customer email",
                @event.ConversationId);
            return;
        }

        ICollection<SupportMessage> messages = await supportRepository.GetLatestMessagesAsync(conversation.Id,
            SupportChatModel.MaxMessages, cancellationToken);
        DateTime readUntil = conversation.CustomerReadAt ?? DateTime.MinValue;
        List<SupportMessage> replies = messages
            .Where(m => @event.ReplyIds.Contains(m.Id) && m.CreatedAt > readUntil)
            .ToList();
        if (replies.Count == 0)
        {
            return;
        }

        SupportMessage? question = messages.LastOrDefault(m => !m.FromAdmin && m.CreatedAt < replies[0].CreatedAt);

        Result result = await emailSender.SendSupportRepliesAsync(conversation.User.Email, question, replies,
            cancellationToken);
        result.ThrowIfEmailFailed();
    }
}
