namespace DroneBuilder.Domain.Events.SupportEvents;

public class SupportRepliesUnreadEvent(Guid conversationId, List<Guid> replyIds) : DomainEvent
{
    public Guid ConversationId { get; init; } = conversationId;
    public List<Guid> ReplyIds { get; init; } = replyIds;
}
