namespace DroneBuilder.Domain.Events.UserEvents;

public class PasswordResetRequestedEvent(Guid userId) : DomainEvent
{
    public Guid UserId { get; init; } = userId;
}
