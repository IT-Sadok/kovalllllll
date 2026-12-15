using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Domain.Entities;
using Microsoft.AspNetCore.SignalR;

namespace DroneBuilder.API.Hubs;

public class SupportNotifier(IHubContext<SupportHub> hub) : ISupportNotifier
{
    public async Task MessageSentAsync(SupportConversation conversation, SupportMessage message, string customerEmail,
        CancellationToken cancellationToken = default)
    {
        await SendAsync("MessageSent", conversation,
            new SupportMessageSent(conversation.Id, customerEmail, message.FromAdmin, message.Text), cancellationToken);
    }

    public async Task ConversationChangedAsync(SupportConversation conversation,
        CancellationToken cancellationToken = default)
    {
        await SendAsync("ConversationChanged", conversation, conversation.Id, cancellationToken);
    }

    private async Task SendAsync(string eventName, SupportConversation conversation, object payload,
        CancellationToken cancellationToken)
    {
        await hub.Clients.User(conversation.UserId.ToString()).SendAsync(eventName, payload, cancellationToken);
        await hub.Clients.Group(SupportHub.AdminsGroup).SendAsync(eventName, payload, cancellationToken);
    }
}

public record SupportMessageSent(Guid ConversationId, string CustomerEmail, bool FromAdmin, string Text);
