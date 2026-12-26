using DroneBuilder.Application.Common.Pagination;
using DroneBuilder.Application.Features.Support;
using DroneBuilder.Domain.Entities;

namespace DroneBuilder.Application.Common.Repositories;

public interface ISupportRepository
{
    Task<SupportConversation?> GetByIdAsync(Guid conversationId, CancellationToken cancellationToken = default);
    Task<SupportConversation?> GetByUserIdAsync(Guid userId, CancellationToken cancellationToken = default);

    Task<SupportMessage?> GetMessageAsync(Guid messageId, CancellationToken cancellationToken = default);

    Task<ICollection<SupportMessage>> GetLatestMessagesAsync(Guid conversationId, int count,
        CancellationToken cancellationToken = default);

    Task<PagedResult<SupportConversationModel>> GetConversationsAsync(PaginationParams pagination,
        SupportConversationState state, CancellationToken cancellationToken = default);

    Task<int> CountWaitingConversationsAsync(CancellationToken cancellationToken = default);
    Task<DateTime?> GetLongestWaitingMessageTimeAsync(CancellationToken cancellationToken = default);

    /// <summary>Conversations with an admin reply that is older than the given time, not read and not emailed yet.</summary>
    Task<List<Guid>> GetConversationIdsWithReplyToEmailAsync(DateTime repliedBefore,
        CancellationToken cancellationToken = default);

    Task AddConversationAsync(SupportConversation conversation, CancellationToken cancellationToken = default);
    Task AddMessageAsync(SupportMessage message, CancellationToken cancellationToken = default);
    Task SaveChangesAsync(CancellationToken cancellationToken = default);
}
