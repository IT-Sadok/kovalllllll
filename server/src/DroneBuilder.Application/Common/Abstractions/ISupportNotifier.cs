using DroneBuilder.Domain.Entities;

namespace DroneBuilder.Application.Common.Abstractions;

public interface ISupportNotifier
{
    Task MessageSentAsync(SupportConversation conversation, SupportMessage message, string customerEmail,
        CancellationToken cancellationToken = default);

    Task ConversationChangedAsync(SupportConversation conversation, CancellationToken cancellationToken = default);
}
