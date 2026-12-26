using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Repositories;
using FluentResults;

namespace DroneBuilder.Application.Features.Support.GetSupportWaitingCount;

public class GetSupportWaitingCountQueryHandler(ISupportRepository supportRepository)
    : IQueryHandler<GetSupportWaitingCountQuery, int>
{
    public async Task<Result<int>> ExecuteAsync(GetSupportWaitingCountQuery query, CancellationToken cancellationToken)
    {
        return Result.Ok(await supportRepository.CountWaitingConversationsAsync(cancellationToken));
    }
}

public record GetSupportWaitingCountQuery;
