using DroneBuilder.Application.Common.Contexts;
using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Domain.Entities;
using FluentResults;

namespace DroneBuilder.Application.Features.Support.GetMySupportChat;

public class GetMySupportChatQueryHandler(ISupportRepository supportRepository, IUserContext userContext)
    : IQueryHandler<GetMySupportChatQuery, SupportChatModel>
{
    public async Task<Result<SupportChatModel>> ExecuteAsync(GetMySupportChatQuery query,
        CancellationToken cancellationToken)
    {
        SupportConversation? conversation =
            await supportRepository.GetByUserIdAsync(userContext.UserId, cancellationToken);
        if (conversation is null)
        {
            return Result.Ok(new SupportChatModel(userContext.UserEmail, false, 0, []));
        }

        ICollection<SupportMessage> messages = await supportRepository.GetLatestMessagesAsync(conversation.Id,
            SupportChatModel.MaxMessages, cancellationToken);

        return Result.Ok(new SupportChatModel(
            userContext.UserEmail,
            conversation.IsClosed,
            messages.Count(m => m.FromAdmin && m.CreatedAt > (conversation.CustomerReadAt ?? DateTime.MinValue)),
            messages.Select(m => m.ToModel()).ToList()));
    }
}

public record GetMySupportChatQuery;
