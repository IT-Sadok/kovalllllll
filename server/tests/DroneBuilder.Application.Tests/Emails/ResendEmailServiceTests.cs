using System.Net;
using System.Text.Json;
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
    public async Task SendPasswordResetAsync_WhenProviderRefuses_ShouldFail()
    {
        _http.StatusCode = HttpStatusCode.TooManyRequests;

        Result result = await _service.SendPasswordResetAsync(Email, Guid.NewGuid(), "abc");

        Assert.True(result.IsFailed);
    }

    private sealed class RecordingHandler : HttpMessageHandler
    {
        public HttpStatusCode StatusCode { get; set; } = HttpStatusCode.OK;
        public string Html { get; private set; } = string.Empty;

        protected override async Task<HttpResponseMessage> SendAsync(HttpRequestMessage request,
            CancellationToken cancellationToken)
        {
            using JsonDocument body = JsonDocument.Parse(await request.Content!.ReadAsStringAsync(cancellationToken));
            Html = body.RootElement.GetProperty("html").GetString()!;

            return new HttpResponseMessage(StatusCode);
        }
    }
}
