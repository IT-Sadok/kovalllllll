using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Events.OrderEvents;
using FluentResults;

namespace DroneBuilder.Application.Common.Abstractions;

public interface IEmailSender
{
    Task<Result> SendEmailConfirmationAsync(string toEmail, Guid userId, string token,
        CancellationToken cancellationToken = default);

    Task<Result> SendPasswordResetAsync(string toEmail, Guid userId, string token,
        CancellationToken cancellationToken = default);

    Task<Result> SendOrderPlacedAsync(string toEmail, Order order, CancellationToken cancellationToken = default);

    Task<Result> SendOrderPaidAsync(string toEmail, Order order, CancellationToken cancellationToken = default);

    Task<Result> SendOrderSentAsync(string toEmail, Order order, CancellationToken cancellationToken = default);

    Task<Result> SendOrderCancelledAsync(string toEmail, Order order, OrderCancellationReason reason,
        CancellationToken cancellationToken = default);

    Task<Result> SendSupportRepliesAsync(string toEmail, SupportMessage? question,
        IReadOnlyList<SupportMessage> replies, CancellationToken cancellationToken = default);
}
