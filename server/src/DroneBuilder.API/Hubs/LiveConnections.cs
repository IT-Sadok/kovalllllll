using System.Collections.Concurrent;
using DroneBuilder.Application.Common.Abstractions;
using Microsoft.AspNetCore.SignalR;

namespace DroneBuilder.API.Hubs;

public class LiveConnections : ILiveConnections
{
    private readonly ConcurrentDictionary<string, HubCallerContext> _connections = new();

    public void Add(HubCallerContext connection) => _connections[connection.ConnectionId] = connection;

    public void Remove(string connectionId) => _connections.TryRemove(connectionId, out _);

    public void CloseAllForUser(Guid userId)
    {
        foreach (HubCallerContext connection in _connections.Values)
        {
            if (connection.UserIdentifier == userId.ToString())
            {
                connection.Abort();
            }
        }
    }
}
