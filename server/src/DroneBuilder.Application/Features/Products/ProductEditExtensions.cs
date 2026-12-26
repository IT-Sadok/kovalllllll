using System.Text.Json;
using System.Text.Json.Nodes;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Entities.Components;

namespace DroneBuilder.Application.Features.Products;

/// <summary>
/// Remembers which values of an imported product were changed by hand. Spec values are tracked one by one, such as
/// "spec.kv". The whole "spec" is tracked when the admin wrote it from scratch.
/// </summary>
public static class ProductEditExtensions
{
    private const string NameField = "name";
    private const string PriceField = "price";
    private const string ManufacturerField = "manufacturer";
    private const string WeightField = "weightGrams";
    private const string AttributesField = "attributes";
    private const string SpecField = "spec";
    private const string SpecFieldPrefix = "spec.";
    private const string SpecTypeKey = "type";

    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);

    /// <summary>Copies the values an import can overwrite, to compare them after the admin's changes.</summary>
    public static JsonObject ReadImportableValues(this Product product)
    {
        List<ProductAttributeModel> attributes = product.Attributes
            .OrderBy(a => a.SortOrder)
            .Select(a => new ProductAttributeModel(a.Name, a.Value))
            .ToList();

        return new JsonObject
        {
            [NameField] = ToNode(product.Name),
            [PriceField] = ToNode(product.Price),
            [ManufacturerField] = ToNode(product.Manufacturer),
            [WeightField] = ToNode(product.WeightGrams),
            [AttributesField] = ToNode(attributes),
            [SpecField] = ToNode(product.Spec?.ToModel())
        };
    }

    public static void RecordEdits(this Product product, JsonObject before)
    {
        if (product.ExternalId is null)
        {
            return;
        }

        JsonObject after = product.ReadImportableValues();

        foreach (string field in new[] { NameField, PriceField, ManufacturerField, WeightField, AttributesField })
        {
            product.RecordEdit(field, before[field], after[field]);
        }

        product.RecordSpecEdits(before[SpecField] as JsonObject, after[SpecField] as JsonObject);
    }

    /// <summary>Updates the product from the source shop and keeps the values an admin changed by hand.</summary>
    public static void ApplyImportedValues(this Product product, string name, decimal price, string? manufacturer,
        decimal? weightGrams, List<ProductAttributeModel> attributes)
    {
        if (!product.KeepsEdit(NameField, name))
        {
            product.Name = name;
        }

        if (!product.KeepsEdit(PriceField, price))
        {
            product.Price = price;
        }

        if (manufacturer is not null && !product.KeepsEdit(ManufacturerField, manufacturer))
        {
            product.Manufacturer = manufacturer;
        }

        if (weightGrams is not null && !product.KeepsEdit(WeightField, weightGrams))
        {
            product.WeightGrams = weightGrams;
        }

        if (!product.KeepsEdit(AttributesField, attributes))
        {
            product.ReplaceAttributes(attributes);
        }
    }

    /// <summary>Returns the spec the product should get from an import, or null when it must keep its own.</summary>
    public static ComponentSpec? MergeImportedSpec(this Product product, ComponentSpec imported)
    {
        ComponentSpecModel importedModel = imported.ToModel();
        if (product.KeepsEdit(SpecField, importedModel))
        {
            return null;
        }

        List<ProductEdit> specEdits = product.Edits.Where(e => e.Field.StartsWith(SpecFieldPrefix)).ToList();
        if (specEdits.Count == 0 || product.Spec is null)
        {
            return importedModel.ToEntity(product.Id);
        }

        JsonObject merged = ToNode(importedModel)!.AsObject();
        JsonObject current = ToNode(product.Spec.ToModel())!.AsObject();
        foreach (ProductEdit edit in specEdits)
        {
            string key = edit.Field[SpecFieldPrefix.Length..];
            edit.ImportedValue = ToJson(merged[key]);
            merged[key] = current[key]?.DeepClone();
        }

        return merged.Deserialize<ComponentSpecModel>(JsonOptions)!.ToEntity(product.Id);
    }

    public static void ReplaceAttributes(this Product product, List<ProductAttributeModel> attributes)
    {
        product.Attributes.Clear();

        for (int i = 0; i < attributes.Count; i++)
        {
            product.Attributes.Add(new ProductAttribute
            {
                ProductId = product.Id,
                Name = attributes[i].Name.Trim(),
                Value = attributes[i].Value.Trim(),
                SortOrder = i
            });
        }
    }

    private static void RecordSpecEdits(this Product product, JsonObject? before, JsonObject? after)
    {
        bool wholeSpecIsEdited = product.Edits.Any(e => e.Field == SpecField);
        bool sameType = before is not null && after is not null &&
                        JsonNode.DeepEquals(before[SpecTypeKey], after[SpecTypeKey]);

        if (wholeSpecIsEdited || !sameType)
        {
            JsonNode? imported = product.TakeImportedSpec(before);
            product.RecordEdit(SpecField, imported, after);
            return;
        }

        foreach (string key in after!.Select(value => value.Key).Where(key => key != SpecTypeKey))
        {
            product.RecordEdit(SpecFieldPrefix + key, before![key], after![key]);
        }
    }

    /// <summary>Rebuilds the spec as the source shop has it and forgets the edits of its single values.</summary>
    private static JsonObject? TakeImportedSpec(this Product product, JsonObject? spec)
    {
        JsonObject? imported = spec?.DeepClone().AsObject();

        foreach (ProductEdit edit in product.Edits.Where(e => e.Field.StartsWith(SpecFieldPrefix)).ToList())
        {
            if (imported is not null)
            {
                imported[edit.Field[SpecFieldPrefix.Length..]] = JsonNode.Parse(edit.ImportedValue);
            }

            product.Edits.Remove(edit);
        }

        return imported;
    }

    private static void RecordEdit(this Product product, string field, JsonNode? before, JsonNode? after)
    {
        ProductEdit? edit = product.Edits.FirstOrDefault(e => e.Field == field);
        JsonNode? imported = edit is null ? before : JsonNode.Parse(edit.ImportedValue);

        if (JsonNode.DeepEquals(imported, after))
        {
            if (edit is not null)
            {
                product.Edits.Remove(edit);
            }

            return;
        }

        if (edit is null)
        {
            product.Edits.Add(new ProductEdit
            {
                ProductId = product.Id,
                Field = field,
                ImportedValue = ToJson(before)
            });
        }
    }

    private static bool KeepsEdit<T>(this Product product, string field, T importedValue)
    {
        ProductEdit? edit = product.Edits.FirstOrDefault(e => e.Field == field);
        if (edit is null)
        {
            return false;
        }

        edit.ImportedValue = ToJson(ToNode(importedValue));
        return true;
    }

    // Parsing the text gives every number the same form, so 33.70 from the database equals 33.7 from a request.
    private static JsonNode? ToNode<T>(T value) => JsonNode.Parse(JsonSerializer.Serialize(value, JsonOptions));

    private static string ToJson(JsonNode? node) => node?.ToJsonString() ?? "null";
}
