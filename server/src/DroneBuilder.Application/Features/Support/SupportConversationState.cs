namespace DroneBuilder.Application.Features.Support;

public enum SupportConversationState
{
    /// <summary>Open, and the customer wrote last.</summary>
    Waiting,

    /// <summary>Open, and an admin wrote last.</summary>
    Answered,
    Closed
}
