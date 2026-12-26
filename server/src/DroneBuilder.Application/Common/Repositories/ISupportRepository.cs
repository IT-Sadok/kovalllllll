using DroneBuilder.Application.Common.Pagination;
using DroneBuilder.Application.Features.Support;
using DroneBuilder.Domain.Entities;

namespace DroneBuilder.Application.Common.Repositories;

public interface ISupportRepository
{
    Task<SupportConversation?> GetByIdAsync(Guid conversationId, CancellationToken cancellationToken = default);
    Task<SupportConversation?> GetByUserIdAsync(Guid userId, CancellationToken cancellationToken = default);

    Task<ICollection<SupportMessage>> GetLatestMessagesAsync(Guid conversationId, int count,
        CancellationToken cancellationToken = default);

    Task<PagedResult<SupportConversationModel>> GetConversationsAsync(PaginationParams pagination, bool closed,
        CancellationToken cancellationToken = default);

    Task<int> CountUnreadConversationsAsync(CancellationToken cancellationToken = default);
    Task<DateTime?> GetOldestUnreadMessageTimeAsync(CancellationToken cancellationToken = default);
    Task AddConversationAsync(SupportConversation conversation, CancellationToken cancellationToken = default);
    Task AddMessageAsync(SupportMessage message, CancellationToken cancellationToken = default);
    Task SaveChangesAsync(CancellationToken cancellationToken = default);
}
