using System.Net.Http.Json;
using System.Text.Json.Serialization;
using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Errors;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Events.OrderEvents;
using DroneBuilder.Infrastructure.Options;
using FluentResults;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;

namespace DroneBuilder.Infrastructure.Services;

public class ResendEmailService(
    HttpClient httpClient,
    IOptions<ResendOptions> options,
    ILogger<ResendEmailService> logger) : IEmailSender
{
    private readonly ResendOptions _options = options.Value;

    private string StorefrontUrl => _options.StorefrontUrl.TrimEnd('/');
    private string OrdersUrl => $"{StorefrontUrl}/orders";

    public Task<Result> SendEmailConfirmationAsync(string toEmail, Guid userId, string token,
        CancellationToken cancellationToken = default)
    {
        string confirmationLink =
            $"{_options.ConfirmationUrl}?userId={userId}&token={Uri.EscapeDataString(token)}";

        var content = new EmailContent(
            "Confirm your DroneBuilder account",
            $"""
             <p>Welcome to DroneBuilder!</p>
             <p>Please confirm your account by following this link:</p>
             <p><a href="{confirmationLink}">Confirm my account</a></p>
             """);

        return SendAsync(toEmail, content, null, cancellationToken);
    }

    public Task<Result> SendPasswordResetAsync(string toEmail, Guid userId, string token,
        CancellationToken cancellationToken = default)
    {
        string resetLink = $"{StorefrontUrl}/reset-password?userId={userId}&token={Uri.EscapeDataString(token)}";

        var content = new EmailContent(
            "Reset your DroneBuilder password",
            $"""
             <p>Someone asked to reset the password for your DroneBuilder account.</p>
             <p><a href="{resetLink}">Set a new password</a></p>
             <p>The link works once, for 24 hours. If you did not ask for it, ignore this email: your password stays the same.</p>
             """);

        return SendAsync(toEmail, content, null, cancellationToken);
    }

    public Task<Result> SendOrderPlacedAsync(string toEmail, Order order,
        CancellationToken cancellationToken = default)
        => SendAsync(toEmail, OrderEmails.Placed(order, OrdersUrl), $"order-placed-{order.Id}", cancellationToken);

    public Task<Result> SendOrderPaidAsync(string toEmail, Order order,
        CancellationToken cancellationToken = default)
        => SendAsync(toEmail, OrderEmails.Paid(order, OrdersUrl), $"order-paid-{order.Id}", cancellationToken);

    public Task<Result> SendOrderSentAsync(string toEmail, Order order,
        CancellationToken cancellationToken = default)
        => SendAsync(toEmail, OrderEmails.Sent(order, OrdersUrl), $"order-sent-{order.Id}", cancellationToken);

    public Task<Result> SendOrderCancelledAsync(string toEmail, Order order, OrderCancellationReason reason,
        CancellationToken cancellationToken = default)
        => SendAsync(toEmail, OrderEmails.Cancelled(order, reason, OrdersUrl), $"order-cancelled-{order.Id}",
            cancellationToken);

    public Task<Result> SendSupportRepliesAsync(string toEmail, SupportMessage? question,
        IReadOnlyList<SupportMessage> replies, CancellationToken cancellationToken = default)
        => SendAsync(toEmail, SupportEmails.Replies(question, replies, StorefrontUrl),
            $"support-reply-{replies[^1].Id}", cancellationToken);

    // Events can be delivered twice. Resend sends only one email per idempotency key.
    private async Task<Result> SendAsync(string toEmail, EmailContent content, string? idempotencyKey,
        CancellationToken cancellationToken)
    {
        using var request = new HttpRequestMessage(HttpMethod.Post, "emails");
        request.Content = JsonContent.Create(new ResendEmailRequest(
            From: _options.FromEmail,
            To: [toEmail],
            Subject: content.Subject,
            Html: content.Html));

        if (idempotencyKey is not null)
        {
            request.Headers.Add("Idempotency-Key", idempotencyKey);
        }

        try
        {
            using HttpResponseMessage response = await httpClient.SendAsync(request, cancellationToken);
            if (response.IsSuccessStatusCode)
            {
                logger.LogInformation("Email \"{Subject}\" sent to {Email}.", content.Subject, toEmail);
                return Result.Ok();
            }

            string body = await response.Content.ReadAsStringAsync(cancellationToken);
            logger.LogError("Resend rejected the email \"{Subject}\" for {Email}. Status: {Status}. Body: {Body}",
                content.Subject, toEmail, (int)response.StatusCode, body);
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error sending the email \"{Subject}\" to {Email}.", content.Subject, toEmail);
        }

        return Result.Fail(new BadRequestError("Could not send the email. Please try again later."));
    }

    private sealed record ResendEmailRequest(
        [property: JsonPropertyName("from")] string From,
        [property: JsonPropertyName("to")] string[] To,
        [property: JsonPropertyName("subject")] string Subject,
        [property: JsonPropertyName("html")] string Html);
}
