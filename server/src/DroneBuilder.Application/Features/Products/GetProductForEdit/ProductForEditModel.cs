using System.Text.Json;

namespace DroneBuilder.Application.Features.Products.GetProductForEdit;

/// <param name="Product">The product with the values customers see.</param>
/// <param name="ImportedValues">What the source shop has for each value an admin changed by hand.</param>
public record ProductForEditModel(ProductModel Product, Dictionary<string, JsonElement> ImportedValues);
