using System.Net;
using System.Net.Http.Headers;
using DroneBuilder.Application.Common.Options;
using DroneBuilder.Application.Features.Imports.RaceDayQuads;
using DroneBuilder.Infrastructure.Imports;

namespace DroneBuilder.Application.Tests.Features.Imports;

public class RaceDayQuadsClientTests
{
    [Fact]
    public async Task GetCollectionProductsAsync_WhenRateLimitedOnce_ShouldWaitAndRetry()
    {
        // Arrange
        var handler = new StubHandler(RateLimited(TimeSpan.Zero), Products());
        RaceDayQuadsClient client = CreateClient(handler);

        // Act
        IReadOnlyList<ShopifyProduct> products = await client.GetCollectionProductsAsync("5-frames", 1, 14);

        // Assert
        Assert.Equal("Frame", Assert.Single(products).Title);
        Assert.Equal(2, handler.Requests);
    }

    [Fact]
    public async Task GetCollectionProductsAsync_WhenAlwaysRateLimited_ShouldGiveUpAfterThreeAttempts()
    {
        // Arrange
        var handler = new StubHandler(RateLimited(TimeSpan.Zero), RateLimited(TimeSpan.Zero), RateLimited(TimeSpan.Zero));
        RaceDayQuadsClient client = CreateClient(handler);

        // Act
        HttpRequestException exception = await Assert.ThrowsAsync<HttpRequestException>(
            () => client.GetCollectionProductsAsync("5-frames", 1, 14));

        // Assert
        Assert.Equal(HttpStatusCode.TooManyRequests, exception.StatusCode);
        Assert.Equal(3, handler.Requests);
    }

    [Fact]
    public async Task GetCollectionProductsAsync_WhenRetryAfterIsTooLong_ShouldGiveUpAtOnce()
    {
        // Arrange
        var handler = new StubHandler(RateLimited(TimeSpan.FromHours(1)));
        RaceDayQuadsClient client = CreateClient(handler);

        // Act
        HttpRequestException exception = await Assert.ThrowsAsync<HttpRequestException>(
            () => client.GetCollectionProductsAsync("5-frames", 1, 14));

        // Assert
        Assert.Equal(HttpStatusCode.TooManyRequests, exception.StatusCode);
        Assert.Equal(1, handler.Requests);
    }

    private static RaceDayQuadsClient CreateClient(HttpMessageHandler handler)
        => new(new HttpClient(handler) { BaseAddress = new Uri("https://example.test/") },
            new RaceDayQuadsImportOptions { RequestDelayMs = 0 });

    private static HttpResponseMessage RateLimited(TimeSpan retryAfter)
    {
        var response = new HttpResponseMessage(HttpStatusCode.TooManyRequests);
        response.Headers.RetryAfter = new RetryConditionHeaderValue(retryAfter);
        return response;
    }

    private static HttpResponseMessage Products() => new(HttpStatusCode.OK)
    {
        Content = new StringContent("""{"products":[{"id":1,"title":"Frame","handle":"frame"}]}""")
        {
            Headers = { ContentType = new MediaTypeHeaderValue("application/json") }
        }
    };

    private sealed class StubHandler(params HttpResponseMessage[] responses) : HttpMessageHandler
    {
        public int Requests { get; private set; }

        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request,
            CancellationToken cancellationToken) => Task.FromResult(responses[Requests++]);
    }
}
