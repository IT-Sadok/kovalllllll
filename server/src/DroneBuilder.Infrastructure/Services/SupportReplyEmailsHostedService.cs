using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Options;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Application.Features.Support.EmailUnreadReplies;
using FluentResults;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace DroneBuilder.Infrastructure.Services;

public class SupportReplyEmailsHostedService(
    IServiceProvider serviceProvider,
    SupportEmailOptions options,
    ILogger<SupportReplyEmailsHostedService> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        TimeSpan interval = TimeSpan.FromMinutes(options.SweepIntervalMinutes);

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await EmailRepliesAsync(stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "Error looking for unread support replies");
            }

            try
            {
                await Task.Delay(interval, stoppingToken);
            }
            catch (OperationCanceledException)
            {
                break;
            }
        }
    }

    private async Task EmailRepliesAsync(CancellationToken cancellationToken)
    {
        DateTime repliedBefore = DateTime.UtcNow.AddMinutes(-options.ReplyDelayMinutes);
        List<Guid> conversationIds;
        using (IServiceScope scope = serviceProvider.CreateScope())
        {
            ISupportRepository supportRepository = scope.ServiceProvider.GetRequiredService<ISupportRepository>();
            conversationIds =
                await supportRepository.GetConversationIdsWithReplyToEmailAsync(repliedBefore, cancellationToken);
        }

        foreach (Guid conversationId in conversationIds)
        {
            await EmailConversationRepliesAsync(conversationId, cancellationToken);
        }
    }

    private async Task EmailConversationRepliesAsync(Guid conversationId, CancellationToken cancellationToken)
    {
        // A failed save leaves its changes in the DbContext, so every conversation gets a scope of its own.
        using IServiceScope scope = serviceProvider.CreateScope();
        IMediator mediator = scope.ServiceProvider.GetRequiredService<IMediator>();

        try
        {
            Result result = await mediator.ExecuteCommandAsync(new EmailUnreadRepliesCommand(conversationId), cancellationToken);
            if (result.IsFailed)
            {
                logger.LogWarning("Unread replies in conversation {ConversationId} were not emailed: {Reason}", conversationId, result.Errors[0].Message);
            }
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogError(ex, "Error emailing unread replies in conversation {ConversationId}", conversationId);
        }
    }
}
