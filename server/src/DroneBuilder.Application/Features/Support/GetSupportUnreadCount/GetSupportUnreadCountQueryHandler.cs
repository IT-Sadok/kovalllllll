using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Repositories;
using FluentResults;

namespace DroneBuilder.Application.Features.Support.GetSupportUnreadCount;

public class GetSupportUnreadCountQueryHandler(ISupportRepository supportRepository)
    : IQueryHandler<GetSupportUnreadCountQuery, int>
{
    public async Task<Result<int>> ExecuteAsync(GetSupportUnreadCountQuery query, CancellationToken cancellationToken)
    {
        return Result.Ok(await supportRepository.CountUnreadConversationsAsync(cancellationToken));
    }
}

public record GetSupportUnreadCountQuery;
