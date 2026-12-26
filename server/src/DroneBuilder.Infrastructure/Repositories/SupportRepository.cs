using DroneBuilder.Application.Common.Pagination;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Application.Features.Support;
using DroneBuilder.Domain.Entities;
using Microsoft.EntityFrameworkCore;

namespace DroneBuilder.Infrastructure.Repositories;

public class SupportRepository(ApplicationDbContext dbContext) : ISupportRepository
{
    public async Task<SupportConversation?> GetByIdAsync(Guid conversationId,
        CancellationToken cancellationToken = default)
    {
        return await dbContext.SupportConversations
            .Include(c => c.User)
            .Include(c => c.AssignedTo)
            .Include(c => c.ClosedBy)
            .FirstOrDefaultAsync(c => c.Id == conversationId, cancellationToken);
    }

    public async Task<SupportConversation?> GetByUserIdAsync(Guid userId, CancellationToken cancellationToken = default)
    {
        return await dbContext.SupportConversations.FirstOrDefaultAsync(c => c.UserId == userId, cancellationToken);
    }

    public async Task<ICollection<SupportMessage>> GetLatestMessagesAsync(Guid conversationId, int count,
        CancellationToken cancellationToken = default)
    {
        List<SupportMessage> messages = await dbContext.SupportMessages
            .AsNoTracking()
            .Include(m => m.Product)
            .Include(m => m.Admin)
            .Where(m => m.ConversationId == conversationId)
            .OrderByDescending(m => m.CreatedAt)
            .ThenBy(m => m.Id)
            .Take(count)
            .ToListAsync(cancellationToken);

        messages.Reverse();
        return messages;
    }

    public async Task<PagedResult<SupportConversationModel>> GetConversationsAsync(PaginationParams pagination,
        bool closed, CancellationToken cancellationToken = default)
    {
        IQueryable<SupportConversation> query = dbContext.SupportConversations.Where(c => c.IsClosed == closed);

        int totalCount = await query.CountAsync(cancellationToken);

        List<SupportConversationModel> items = await query
            .OrderByDescending(c => c.LastMessageAt)
            .ThenBy(c => c.Id)
            .Skip((pagination.Page - 1) * pagination.PageSize)
            .Take(pagination.PageSize)
            .Select(c => new
            {
                Conversation = c,
                c.User!.Email,
                AssignedToEmail = c.AssignedTo!.Email,
                UnreadCount = c.Messages.Count(m =>
                    !m.FromAdmin && (c.AdminReadAt == null || m.CreatedAt > c.AdminReadAt)),
                LastMessage = c.Messages.OrderByDescending(m => m.CreatedAt).First()
            })
            .Select(x => new SupportConversationModel(x.Conversation.Id, x.Email!, x.Conversation.IsClosed,
                x.UnreadCount, x.LastMessage.Text, x.LastMessage.FromAdmin, x.Conversation.LastMessageAt,
                x.AssignedToEmail))
            .ToListAsync(cancellationToken);

        return new PagedResult<SupportConversationModel>
        {
            Items = items,
            TotalCount = totalCount,
            Page = pagination.Page,
            PageSize = pagination.PageSize
        };
    }

    public async Task<int> CountUnreadConversationsAsync(CancellationToken cancellationToken = default)
    {
        return await dbContext.SupportConversations.CountAsync(
            c => c.Messages.Any(m => !m.FromAdmin && (c.AdminReadAt == null || m.CreatedAt > c.AdminReadAt)),
            cancellationToken);
    }

    public async Task<DateTime?> GetOldestUnreadMessageTimeAsync(CancellationToken cancellationToken = default)
    {
        return await dbContext.SupportMessages
            .Where(m => !m.FromAdmin && (m.Conversation!.AdminReadAt == null || m.CreatedAt > m.Conversation.AdminReadAt))
            .MinAsync(m => (DateTime?)m.CreatedAt, cancellationToken);
    }

    public async Task AddConversationAsync(SupportConversation conversation,
        CancellationToken cancellationToken = default)
    {
        await dbContext.SupportConversations.AddAsync(conversation, cancellationToken);
    }

    public async Task AddMessageAsync(SupportMessage message, CancellationToken cancellationToken = default)
    {
        await dbContext.SupportMessages.AddAsync(message, cancellationToken);
    }

    public async Task SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        await dbContext.SaveChangesAsync(cancellationToken);
    }
}
