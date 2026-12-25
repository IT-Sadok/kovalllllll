using System.Text;
using System.Text.Json;
using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Events.UserEvents;
using DroneBuilder.Infrastructure.Common;
using FluentResults;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Extensions.Logging;

namespace DroneBuilder.Infrastructure.MessageBroker.Handlers.UserHandlers;

public class PasswordResetRequestedEventHandler(
    UserManager<User> userManager,
    IEmailSender emailSender,
    ILogger<PasswordResetRequestedEventHandler> logger) : IEventHandler
{
    public string EventType => typeof(PasswordResetRequestedEvent).FullName!;

    public async Task HandleAsync(string json, CancellationToken cancellationToken = default)
    {
        PasswordResetRequestedEvent? @event = JsonSerializer.Deserialize<PasswordResetRequestedEvent>(json,
            JsonSettings.JsonSerializerOptions);

        if (@event == null)
        {
            logger.LogWarning("Invalid PasswordResetRequestedEvent");
            return;
        }

        User? user = await userManager.FindByIdAsync(@event.UserId.ToString());
        if (user?.Email is null)
        {
            logger.LogWarning("Password reset skipped: user {UserId} has no email", @event.UserId);
            return;
        }

        string token = await userManager.GeneratePasswordResetTokenAsync(user);
        string encodedToken = WebEncoders.Base64UrlEncode(Encoding.UTF8.GetBytes(token));

        Result result = await emailSender.SendPasswordResetAsync(user.Email, user.Id, encodedToken, cancellationToken);
        result.ThrowIfEmailFailed();
    }
}
