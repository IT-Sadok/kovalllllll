using DroneBuilder.Application.Features.Builds.CheckBuild;
using DroneBuilder.Application.Features.Builds.SavedBuilds;
using DroneBuilder.Domain.Entities;

namespace DroneBuilder.Application.Features.Support;

public record SupportMessageModel(
    Guid Id,
    bool FromAdmin,
    string Text,
    SupportProductModel? Product,
    SupportOrderModel? Order,
    SupportBuildModel? Build,
    DateTime CreatedAt,
    string? AdminEmail = null);

public record SupportProductModel(Guid Id, string Name, decimal Price, string? ImageUrl, bool IsAvailable);

public record SupportOrderModel(Guid Id, Status Status, decimal TotalPrice, DateTime CreatedAt);

public record SupportBuildModel(string? Name, IReadOnlyList<SavedBuildItemModel> Items);

public record SupportChatModel(
    string CustomerEmail,
    bool IsClosed,
    int UnreadCount,
    ICollection<SupportMessageModel> Messages,
    string? AssignedToEmail = null,
    string? ClosedByEmail = null,
    Guid? CustomerId = null)
{
    public const int MaxMessages = 200;
}

public record SupportConversationModel(
    Guid Id,
    string CustomerEmail,
    bool IsClosed,
    int UnreadCount,
    string LastMessage,
    bool LastMessageFromAdmin,
    DateTime LastMessageAt,
    string? AssignedToEmail);

public record SendSupportMessageModel(
    string Text,
    Guid? ProductId = null,
    Guid? OrderId = null,
    SendSupportBuildModel? Build = null);

public record SendSupportBuildModel(string? Name, List<BuildItemModel> Items);

public record ReplySupportMessageModel(string Text, Guid? ProductId = null);
