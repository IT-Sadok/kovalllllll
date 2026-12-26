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

    public async Task<SupportMessage?> GetMessageAsync(Guid messageId, CancellationToken cancellationToken = default)
    {
        return await MessagesWithAttachments().FirstOrDefaultAsync(m => m.Id == messageId, cancellationToken);
    }

    public async Task<ICollection<SupportMessage>> GetLatestMessagesAsync(Guid conversationId, int count,
        CancellationToken cancellationToken = default)
    {
        List<SupportMessage> messages = await MessagesWithAttachments()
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
        SupportConversationState state, CancellationToken cancellationToken = default)
    {
        IQueryable<SupportConversation> query = state switch
        {
            SupportConversationState.Waiting => WaitingConversations(),
            SupportConversationState.Answered => dbContext.SupportConversations
                .Where(c => !c.IsClosed && c.Messages.OrderByDescending(m => m.CreatedAt).First().FromAdmin),
            _ => dbContext.SupportConversations.Where(c => c.IsClosed)
        };

        int totalCount = await query.CountAsync(cancellationToken);

        IOrderedQueryable<SupportConversation> ordered = state == SupportConversationState.Waiting
            ? query.OrderBy(c => c.LastMessageAt)
            : query.OrderByDescending(c => c.LastMessageAt);

        List<SupportConversationModel> items = await ordered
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

    public async Task<int> CountWaitingConversationsAsync(CancellationToken cancellationToken = default)
    {
        return await WaitingConversations().CountAsync(cancellationToken);
    }

    public async Task<DateTime?> GetLongestWaitingMessageTimeAsync(CancellationToken cancellationToken = default)
    {
        return await WaitingConversations().MinAsync(c => (DateTime?)c.LastMessageAt, cancellationToken);
    }

    public async Task<List<Guid>> GetConversationIdsWithReplyToEmailAsync(DateTime repliedBefore,
        CancellationToken cancellationToken = default)
    {
        return await dbContext.SupportConversations
            .Where(c => c.Messages.Any(m =>
                m.FromAdmin
                && m.CreatedAt <= repliedBefore
                && (c.CustomerReadAt == null || m.CreatedAt > c.CustomerReadAt)
                && (c.RepliesEmailedUntil == null || m.CreatedAt > c.RepliesEmailedUntil)))
            .Select(c => c.Id)
            .ToListAsync(cancellationToken);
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

    private IQueryable<SupportMessage> MessagesWithAttachments()
        => dbContext.SupportMessages
            .AsNoTracking()
            .Include(m => m.Product)
                .ThenInclude(p => p!.Images)
            .Include(m => m.Order)
            .Include(m => m.BuildItems)
                .ThenInclude(i => i.Product)
                    .ThenInclude(p => p!.Images);

    private IQueryable<SupportConversation> WaitingConversations()
        => dbContext.SupportConversations
            .Where(c => !c.IsClosed && !c.Messages.OrderByDescending(m => m.CreatedAt).First().FromAdmin);
}
