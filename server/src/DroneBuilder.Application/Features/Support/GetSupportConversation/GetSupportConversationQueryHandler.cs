using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using FluentResults;

namespace DroneBuilder.Application.Features.Support.GetSupportConversation;

public class GetSupportConversationQueryHandler(ISupportRepository supportRepository)
    : IQueryHandler<GetSupportConversationQuery, SupportChatModel>
{
    public async Task<Result<SupportChatModel>> ExecuteAsync(GetSupportConversationQuery query,
        CancellationToken cancellationToken)
    {
        SupportConversation? conversation =
            await supportRepository.GetByIdAsync(query.ConversationId, cancellationToken);
        if (conversation is null)
        {
            return Result.Fail(new NotFoundError($"Conversation with id {query.ConversationId} not found."));
        }

        ICollection<SupportMessage> messages = await supportRepository.GetLatestMessagesAsync(conversation.Id,
            SupportChatModel.MaxMessages, cancellationToken);

        return Result.Ok(new SupportChatModel(
            conversation.User?.Email ?? string.Empty,
            conversation.IsClosed,
            messages.Count(m => !m.FromAdmin && m.CreatedAt > (conversation.AdminReadAt ?? DateTime.MinValue)),
            messages.Select(m => m.ToAdminModel()).ToList(),
            conversation.AssignedTo?.Email,
            conversation.ClosedBy?.Email,
            conversation.UserId));
    }
}

public record GetSupportConversationQuery(Guid ConversationId);
