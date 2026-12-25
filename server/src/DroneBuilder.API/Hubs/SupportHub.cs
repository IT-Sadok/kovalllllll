using DroneBuilder.Domain.Constants;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;

namespace DroneBuilder.API.Hubs;

[Authorize]
public class SupportHub(LiveConnections liveConnections) : Hub
{
    public const string AdminsGroup = "admins";

    public override async Task OnConnectedAsync()
    {
        liveConnections.Add(Context);

        if (Context.User?.IsInRole(RoleNames.Admin) == true)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, AdminsGroup);
        }

        await base.OnConnectedAsync();
    }

    public override async Task OnDisconnectedAsync(Exception? exception)
    {
        liveConnections.Remove(Context.ConnectionId);

        await base.OnDisconnectedAsync(exception);
    }
}
