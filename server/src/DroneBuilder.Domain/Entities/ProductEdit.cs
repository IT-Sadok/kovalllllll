namespace DroneBuilder.Domain.Entities;

/// <summary>A value of an imported product that an admin changed by hand, so the import must not overwrite it.</summary>
public class ProductEdit
{
    public Guid ProductId { get; set; }
    public string Field { get; set; } = string.Empty;

    /// <summary>The latest value from the source shop, as JSON.</summary>
    public string ImportedValue { get; set; } = string.Empty;
}
