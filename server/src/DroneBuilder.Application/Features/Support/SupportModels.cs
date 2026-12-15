namespace DroneBuilder.Application.Features.Support;

public record SupportMessageModel(
    Guid Id,
    bool FromAdmin,
    string Text,
    Guid? ProductId,
    string? ProductName,
    DateTime CreatedAt);

public record SupportChatModel(
    string CustomerEmail,
    bool IsClosed,
    int UnreadCount,
    ICollection<SupportMessageModel> Messages)
{
    public const int MaxMessages = 200;
}

public record SupportConversationModel(
    Guid Id,
    string CustomerEmail,
    bool IsClosed,
    int UnreadCount,
    string LastMessage,
    bool LastMessageFromAdmin,
    DateTime LastMessageAt);

public record SendSupportMessageModel(string Text, Guid? ProductId);

public record ReplySupportMessageModel(string Text);
