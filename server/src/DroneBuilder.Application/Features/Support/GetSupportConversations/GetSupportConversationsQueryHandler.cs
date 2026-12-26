using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Pagination;
using DroneBuilder.Application.Common.Repositories;
using FluentResults;

namespace DroneBuilder.Application.Features.Support.GetSupportConversations;

public class GetSupportConversationsQueryHandler(ISupportRepository supportRepository)
    : IQueryHandler<GetSupportConversationsQuery, PagedResult<SupportConversationModel>>
{
    public async Task<Result<PagedResult<SupportConversationModel>>> ExecuteAsync(GetSupportConversationsQuery query,
        CancellationToken cancellationToken)
    {
        return Result.Ok(
            await supportRepository.GetConversationsAsync(query.Pagination, query.State, cancellationToken));
    }
}

public record GetSupportConversationsQuery(PaginationParams Pagination, SupportConversationState State);
