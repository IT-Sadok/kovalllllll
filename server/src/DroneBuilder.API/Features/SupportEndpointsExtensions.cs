using DroneBuilder.API.Common.Authorization;
using DroneBuilder.API.Common.Extensions;
using DroneBuilder.API.Common.Routes;
using DroneBuilder.API.Hubs;
using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Pagination;
using DroneBuilder.Application.Features.Support;
using DroneBuilder.Application.Features.Support.AssignSupportConversation;
using DroneBuilder.Application.Features.Support.CloseSupportConversation;
using DroneBuilder.Application.Features.Support.GetMySupportChat;
using DroneBuilder.Application.Features.Support.GetSupportConversation;
using DroneBuilder.Application.Features.Support.GetSupportConversations;
using DroneBuilder.Application.Features.Support.GetSupportWaitingCount;
using DroneBuilder.Application.Features.Support.MarkMySupportChatRead;
using DroneBuilder.Application.Features.Support.MarkSupportConversationRead;
using DroneBuilder.Application.Features.Support.ReplyToSupportConversation;
using DroneBuilder.Application.Features.Support.SendSupportMessage;
using FluentResults;

namespace DroneBuilder.API.Features;

public static class SupportEndpointsExtensions
{
    public static IEndpointRouteBuilder MapSupportEndpoints(this IEndpointRouteBuilder app)
    {
        app.MapHub<SupportHub>(ApiRoutes.Support.Hub, options => options.CloseOnAuthenticationExpiration = true);

        app.MapGet(ApiRoutes.Support.MyChat,
                async (IMediator mediator, CancellationToken cancellationToken) =>
                {
                    Result<SupportChatModel> result =
                        await mediator.ExecuteQueryAsync<GetMySupportChatQuery, SupportChatModel>(
                            new GetMySupportChatQuery(), cancellationToken);
                    return result.ToHttpResult();
                }).WithTags("Support")
            .RequireAuthorization();

        app.MapPost(ApiRoutes.Support.SendMessage,
                async (SendSupportMessageModel model, IMediator mediator, CancellationToken cancellationToken) =>
                {
                    Result<SupportMessageModel> result =
                        await mediator.ExecuteCommandAsync<SendSupportMessageCommand, SupportMessageModel>(
                            new SendSupportMessageCommand(model), cancellationToken);
                    return result.ToHttpResult();
                }).WithTags("Support")
            .RequireAuthorization()
            .RequireRateLimiting(RateLimitingExtension.SupportPolicy);

        app.MapPost(ApiRoutes.Support.MarkMyChatRead,
                async (IMediator mediator, CancellationToken cancellationToken) =>
                {
                    Result result =
                        await mediator.ExecuteCommandAsync(
                            new MarkMySupportChatReadCommand(), cancellationToken);
                    return result.ToHttpResult();
                }).WithTags("Support")
            .RequireAuthorization();

        app.MapGet(ApiRoutes.Support.GetConversations,
                async ([AsParameters] PaginationParams pagination, SupportConversationState state, IMediator mediator, CancellationToken cancellationToken) =>
                {
                    Result<PagedResult<SupportConversationModel>> result =
                        await mediator.ExecuteQueryAsync<GetSupportConversationsQuery, PagedResult<SupportConversationModel>>(
                            new GetSupportConversationsQuery(pagination, state), cancellationToken);
                    return result.ToHttpResult();
                }).WithTags("Support")
            .RequireAuthorization(PolicyNames.Admin);

        app.MapGet(ApiRoutes.Support.GetWaitingCount,
                async (IMediator mediator, CancellationToken cancellationToken) =>
                {
                    Result<int> result =
                        await mediator.ExecuteQueryAsync<GetSupportWaitingCountQuery, int>(
                            new GetSupportWaitingCountQuery(), cancellationToken);
                    return result.ToHttpResult();
                }).WithTags("Support")
            .RequireAuthorization(PolicyNames.Admin);

        app.MapGet(ApiRoutes.Support.GetConversation,
                async (Guid conversationId, IMediator mediator, CancellationToken cancellationToken) =>
                {
                    Result<SupportChatModel> result =
                        await mediator.ExecuteQueryAsync<GetSupportConversationQuery, SupportChatModel>(
                            new GetSupportConversationQuery(conversationId), cancellationToken);
                    return result.ToHttpResult();
                }).WithTags("Support")
            .RequireAuthorization(PolicyNames.Admin);

        app.MapPost(ApiRoutes.Support.Reply,
                async (Guid conversationId, ReplySupportMessageModel model, IMediator mediator, CancellationToken cancellationToken) =>
                {
                    Result<SupportMessageModel> result =
                        await mediator.ExecuteCommandAsync<ReplyToSupportConversationCommand, SupportMessageModel>(
                            new ReplyToSupportConversationCommand(conversationId, model), cancellationToken);
                    return result.ToHttpResult();
                }).WithTags("Support")
            .RequireAuthorization(PolicyNames.Admin);

        app.MapPost(ApiRoutes.Support.MarkRead,
                async (Guid conversationId, IMediator mediator, CancellationToken cancellationToken) =>
                {
                    Result result =
                        await mediator.ExecuteCommandAsync(
                            new MarkSupportConversationReadCommand(conversationId), cancellationToken);
                    return result.ToHttpResult();
                }).WithTags("Support")
            .RequireAuthorization(PolicyNames.Admin);

        app.MapPost(ApiRoutes.Support.Assign,
                async (Guid conversationId, IMediator mediator, CancellationToken cancellationToken) =>
                {
                    Result result =
                        await mediator.ExecuteCommandAsync(
                            new AssignSupportConversationCommand(conversationId), cancellationToken);
                    return result.ToHttpResult();
                }).WithTags("Support")
            .RequireAuthorization(PolicyNames.Admin);

        app.MapPost(ApiRoutes.Support.Close,
                async (Guid conversationId, IMediator mediator, CancellationToken cancellationToken) =>
                {
                    Result result =
                        await mediator.ExecuteCommandAsync(
                            new CloseSupportConversationCommand(conversationId), cancellationToken);
                    return result.ToHttpResult();
                }).WithTags("Support")
            .RequireAuthorization(PolicyNames.Admin);

        return app;
    }
}
