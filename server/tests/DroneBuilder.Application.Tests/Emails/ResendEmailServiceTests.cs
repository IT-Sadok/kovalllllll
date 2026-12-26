using System.Net;
using System.Text.Json;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Events.OrderEvents;
using DroneBuilder.Infrastructure.Options;
using DroneBuilder.Infrastructure.Services;
using FluentResults;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;

namespace DroneBuilder.Application.Tests.Emails;

public class ResendEmailServiceTests
{
    private const string Email = "pilot@example.com";

    private readonly RecordingHandler _http = new();
    private readonly ResendEmailService _service;

    private readonly Order _order = new()
    {
        Id = Guid.Parse("1e67414f-f967-41e8-b09a-7a176e1b557d"),
        TotalPrice = 51.98m,
        PaymentDueAt = new DateTime(2026, 12, 25, 15, 6, 0, DateTimeKind.Utc),
        OrderItems = [new OrderItem { ProductName = "Motor <b>2810</b>", Quantity = 2, PriceAtPurchase = 25.99m }]
    };

    public ResendEmailServiceTests()
    {
        var options = new ResendOptions
        {
            FromEmail = "shop@example.com",
            ConfirmationUrl = "https://shop.example.com/confirm-email",
            StorefrontUrl = "https://shop.example.com/"
        };
        var client = new HttpClient(_http) { BaseAddress = new Uri("https://email.example.com/") };
        _service = new ResendEmailService(client, Options.Create(options), NullLogger<ResendEmailService>.Instance);
    }

    [Fact]
    public async Task SendPasswordResetAsync_ShouldLinkToTheStorefront()
    {
        var userId = Guid.NewGuid();

        await _service.SendPasswordResetAsync(Email, userId, "abc");

        Assert.Contains($"https://shop.example.com/reset-password?userId={userId}&token=abc", _http.Html);
    }

    [Fact]
    public async Task SendOrderPlacedAsync_ShouldShowDeadlineItemsAndTotal()
    {
        await _service.SendOrderPlacedAsync(Email, _order);

        Assert.Equal("Order 1E67414F is waiting for payment", _http.Subject);
        Assert.Contains("Dec 25, 15:06 UTC", _http.Html.Replace("<strong>", "").Replace("</strong>", ""));
        Assert.Contains("Motor &lt;b&gt;2810&lt;/b&gt;, 2 pcs: $51.98", _http.Html);
        Assert.Contains("https://shop.example.com/orders", _http.Html);
    }

    [Theory]
    [InlineData(OrderCancellationReason.ByCustomer, "You cancelled order")]
    [InlineData(OrderCancellationReason.PaymentTimeRanOut, "not paid in time")]
    [InlineData(OrderCancellationReason.ByShop, "The shop cancelled order")]
    public async Task SendOrderCancelledAsync_ShouldExplainTheReason(OrderCancellationReason reason, string expected)
    {
        await _service.SendOrderCancelledAsync(Email, _order, reason);

        Assert.Contains(expected, _http.Html);
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task SendOrderCancelledAsync_ShouldMentionTheRefundOnlyWhenMoneyWasReturned(bool refunded)
    {
        _order.RefundedAt = refunded ? DateTime.UtcNow : null;

        await _service.SendOrderCancelledAsync(Email, _order, OrderCancellationReason.ByShop);

        Assert.Equal(refunded, _http.Html.Contains("We have refunded <strong>$51.98</strong>"));
    }

    [Fact]
    public async Task SendOrderPaidAsync_WhenSentTwice_ShouldUseTheSameIdempotencyKey()
    {
        await _service.SendOrderPaidAsync(Email, _order);
        await _service.SendOrderPaidAsync(Email, _order);

        Assert.Equal([$"order-paid-{_order.Id}", $"order-paid-{_order.Id}"], _http.IdempotencyKeys);
    }

    [Fact]
    public async Task SendOrderSentAsync_WhenProviderRefuses_ShouldFail()
    {
        _http.StatusCode = HttpStatusCode.TooManyRequests;

        Result result = await _service.SendOrderSentAsync(Email, _order);

        Assert.True(result.IsFailed);
    }

    [Fact]
    public async Task SendSupportRepliesAsync_ShouldShowQuestionRepliesProductAndChatLink()
    {
        var product = new Product { Name = "DogCom 4S" };
        var question = new SupportMessage { Text = "Which <b>battery</b>?" };
        var reply = new SupportMessage { Text = "A larger one:\nit fits", Product = product };

        await _service.SendSupportRepliesAsync(Email, question, [reply]);

        Assert.Equal("Support answered your question", _http.Subject);
        Assert.Contains("You asked: Which &lt;b&gt;battery&lt;/b&gt;?", _http.Html);
        Assert.Contains("A larger one:<br>it fits", _http.Html);
        Assert.Contains($"https://shop.example.com/products/{product.Id}", _http.Html);
        Assert.Contains("https://shop.example.com/?support=open", _http.Html);
        Assert.Equal([$"support-reply-{reply.Id}"], _http.IdempotencyKeys);
    }

    private sealed class RecordingHandler : HttpMessageHandler
    {
        public HttpStatusCode StatusCode { get; set; } = HttpStatusCode.OK;
        public string Subject { get; private set; } = string.Empty;
        public string Html { get; private set; } = string.Empty;
        public List<string> IdempotencyKeys { get; } = [];

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request,
            CancellationToken cancellationToken)
        {
            using JsonDocument body = JsonDocument.Parse(await request.Content!.ReadAsStringAsync(cancellationToken));
            Subject = body.RootElement.GetProperty("subject").GetString()!;
            Html = body.RootElement.GetProperty("html").GetString()!;

            if (request.Headers.TryGetValues("Idempotency-Key", out IEnumerable<string>? keys))
            {
                IdempotencyKeys.AddRange(keys);
            }

            return new HttpResponseMessage(StatusCode);
        }
    }
}
