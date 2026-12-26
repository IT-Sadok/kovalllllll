using System.Text.Json.Serialization;

namespace DroneBuilder.Application.Features.Products;

[JsonConverter(typeof(JsonStringEnumConverter<ProductDataFilter>))]
public enum ProductDataFilter
{
    /// <summary>Parts that count towards the weight of a build but have no weight.</summary>
    NoWeight,

    /// <summary>Motors without a max thrust.</summary>
    NoThrust,

    /// <summary>Products with values an admin changed by hand.</summary>
    Edited
}
