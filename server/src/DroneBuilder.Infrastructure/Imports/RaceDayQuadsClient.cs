using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using DroneBuilder.Application.Common.Abstractions;
using DroneBuilder.Application.Common.Options;
using DroneBuilder.Application.Features.Imports.RaceDayQuads;

namespace DroneBuilder.Infrastructure.Imports;

public class RaceDayQuadsClient(HttpClient httpClient, RaceDayQuadsImportOptions options) : IRaceDayQuadsClient
{
    private const int MaxAttempts = 3;
    private static readonly TimeSpan DefaultRetryAfter = TimeSpan.FromSeconds(60);
    private static readonly TimeSpan MaxRetryAfter = TimeSpan.FromMinutes(5);

    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.SnakeCaseLower,
        PropertyNameCaseInsensitive = true
    };

    public async Task<IReadOnlyList<ShopifyProduct>> GetCollectionProductsAsync(string collectionHandle, int page,
        int limit, CancellationToken cancellationToken = default)
    {
        string url = $"collections/{Uri.EscapeDataString(collectionHandle)}/products.json?limit={limit}&page={page}";

        for (int attempt = 1; ; attempt++)
        {
            await Task.Delay(options.RequestDelayMs, cancellationToken);

            using HttpResponseMessage response = await httpClient.GetAsync(url, cancellationToken);
            if (response.StatusCode != HttpStatusCode.TooManyRequests)
            {
                response.EnsureSuccessStatusCode();
                ShopifyProductsResponse? content =
                    await response.Content.ReadFromJsonAsync<ShopifyProductsResponse>(JsonOptions, cancellationToken);
                return content?.Products ?? [];
            }

            TimeSpan retryAfter = response.Headers.RetryAfter?.Delta ?? DefaultRetryAfter;
            if (attempt == MaxAttempts || retryAfter > MaxRetryAfter)
            {
                throw new HttpRequestException("RaceDayQuads is limiting requests (429). Try the import again later.",
                    null, HttpStatusCode.TooManyRequests);
            }

            await Task.Delay(retryAfter, cancellationToken);
        }
    }

    private sealed record ShopifyProductsResponse(List<ShopifyProduct> Products);
}
