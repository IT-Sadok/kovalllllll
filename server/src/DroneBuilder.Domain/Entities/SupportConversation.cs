namespace DroneBuilder.Domain.Entities;

public class SupportConversation
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid UserId { get; set; }
    public User? User { get; set; }
    public Guid? AssignedToId { get; set; }
    public User? AssignedTo { get; set; }
    public bool IsClosed { get; set; }
    public Guid? ClosedById { get; set; }
    public User? ClosedBy { get; set; }
    public DateTime LastMessageAt { get; set; } = DateTime.UtcNow;
    public DateTime? CustomerReadAt { get; set; }
    public DateTime? AdminReadAt { get; set; }

    /// <summary>Admin replies up to this time have already been emailed to the customer.</summary>
    public DateTime? RepliesEmailedUntil { get; set; }

    public ICollection<SupportMessage> Messages { get; set; } = [];
}
