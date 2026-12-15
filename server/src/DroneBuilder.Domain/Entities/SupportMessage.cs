namespace DroneBuilder.Domain.Entities;

public class SupportMessage
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ConversationId { get; set; }
    public SupportConversation? Conversation { get; set; }
    public bool FromAdmin { get; set; }
    public Guid? AdminId { get; set; }
    public User? Admin { get; set; }
    public string Text { get; set; } = string.Empty;
    public Guid? ProductId { get; set; }
    public Product? Product { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
