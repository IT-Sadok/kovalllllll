namespace DroneBuilder.Application.Common.Abstractions;

public interface ILiveConnections
{
    void CloseAllForUser(Guid userId);
}
