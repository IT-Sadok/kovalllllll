using DroneBuilder.Application.Common.Mediator.Interfaces;
using DroneBuilder.Application.Common.Options;
using DroneBuilder.Application.Common.Repositories;
using DroneBuilder.Application.Features.Orders.ExpireOrder;
using FluentResults;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;

namespace DroneBuilder.Infrastructure.Services;

public class ExpiredOrdersHostedService(
    IServiceProvider serviceProvider,
    OrderReservationOptions options,
    ILogger<ExpiredOrdersHostedService> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        TimeSpan interval = TimeSpan.FromMinutes(options.SweepIntervalMinutes);

        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                await ExpireOrdersAsync(stoppingToken);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "Error looking for unpaid orders");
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

    private async Task ExpireOrdersAsync(CancellationToken cancellationToken)
    {
        List<Guid> orderIds;
        using (IServiceScope scope = serviceProvider.CreateScope())
        {
            IOrderRepository orderRepository = scope.ServiceProvider.GetRequiredService<IOrderRepository>();
            orderIds = await orderRepository.GetUnpaidOrderIdsDueBeforeAsync(DateTime.UtcNow, cancellationToken);
        }

        foreach (Guid orderId in orderIds)
        {
            await ExpireOrderAsync(orderId, cancellationToken);
        }
    }

    private async Task ExpireOrderAsync(Guid orderId, CancellationToken cancellationToken)
    {
        // A failed save leaves its changes in the DbContext, so every order gets a scope of its own.
        using IServiceScope scope = serviceProvider.CreateScope();
        IMediator mediator = scope.ServiceProvider.GetRequiredService<IMediator>();

        try
        {
            Result result = await mediator.ExecuteCommandAsync(new ExpireOrderCommand(orderId), cancellationToken);
            if (result.IsFailed)
            {
                logger.LogWarning("Unpaid order {OrderId} was not closed: {Reason}", orderId, result.Errors[0].Message);
            }
        }
        catch (Exception ex) when (ex is not OperationCanceledException)
        {
            logger.LogError(ex, "Error closing unpaid order {OrderId}", orderId);
        }
    }
}
