using DroneBuilder.Domain.Entities;

namespace DroneBuilder.Application.Features.Support;

public static class SupportMappingExtensions
{
    public static SupportMessageModel ToModel(this SupportMessage message)
        => new(message.Id, message.FromAdmin, message.Text, message.ProductId, message.Product?.Name, message.CreatedAt);

    public static SupportMessageModel ToAdminModel(this SupportMessage message)
        => message.ToModel() with { AdminEmail = message.Admin?.Email };
}
