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
    public Guid? OrderId { get; set; }
    public Order? Order { get; set; }
    public string? BuildName { get; set; }

    /// <summary>The parts at the moment of sending, because the customer can change or delete the build later.</summary>
    public ICollection<SupportMessageBuildItem> BuildItems { get; set; } = [];

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
