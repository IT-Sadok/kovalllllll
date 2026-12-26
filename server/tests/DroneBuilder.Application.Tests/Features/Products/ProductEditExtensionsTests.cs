using System.Text.Json.Nodes;
using DroneBuilder.Application.Features.Products;
using DroneBuilder.Domain.Entities;
using DroneBuilder.Domain.Entities.Components;

namespace DroneBuilder.Application.Tests.Features.Products;

public class ProductEditExtensionsTests
{
    private readonly Product _product = new()
    {
        ExternalId = "701",
        Name = "Motor",
        Price = 19.49m,
        Category = ProductCategory.Motor,
        WeightGrams = 33.70m,
        Spec = MotorSpec(1950, null)
    };

    [Fact]
    public void RecordEdits_WhenProductIsNotImported_ShouldRememberNothing()
    {
        // Arrange
        _product.ExternalId = null;

        // Act
        Edit(p => p.Price = 17.99m);

        // Assert
        Assert.Empty(_product.Edits);
    }

    [Fact]
    public void RecordEdits_WhenOnlyTheNumberFormatDiffers_ShouldRememberNothing()
    {
        // Act
        Edit(p => p.WeightGrams = 33.7m);

        // Assert
        Assert.Empty(_product.Edits);
    }

    [Fact]
    public void RecordEdits_WhenValueChangesTwice_ShouldKeepTheImportedValue()
    {
        // Act
        Edit(p => p.Price = 17.99m);
        Edit(p => p.Price = 15m);

        // Assert
        Assert.Equal("19.49", Assert.Single(_product.Edits).ImportedValue);
    }

    [Fact]
    public void RecordEdits_WhenValueReturnsToTheImportedOne_ShouldForgetTheEdit()
    {
        // Act
        Edit(p => p.Price = 17.99m);
        Edit(p => p.Price = 19.49m);

        // Assert
        Assert.Empty(_product.Edits);
    }

    [Fact]
    public void RecordEdits_WhenOneSpecValueChanges_ShouldRememberOnlyThatValue()
    {
        // Act
        Edit(p => p.Spec = MotorSpec(1950, 1700));

        // Assert
        ProductEdit edit = Assert.Single(_product.Edits);
        Assert.Equal("spec.maxThrustGrams", edit.Field);
        Assert.Equal("null", edit.ImportedValue);
    }

    [Fact]
    public void RecordEdits_WhenSpecIsWrittenFromScratch_ShouldRememberTheWholeSpec()
    {
        // Arrange
        _product.Spec = null;

        // Act
        Edit(p => p.Spec = MotorSpec(1950, 1700));

        // Assert
        Assert.Equal("spec", Assert.Single(_product.Edits).Field);
    }

    [Fact]
    public void RecordEdits_WhenSpecTypeChangesAndReturns_ShouldGoBackToTheImportedSpec()
    {
        // Arrange
        Edit(p => p.Spec = MotorSpec(1950, 1700));

        // Act
        Edit(p => p.Spec = new CameraSpec());
        ProductEdit whileCamera = Assert.Single(_product.Edits);
        Edit(p => p.Spec = MotorSpec(1950, null));

        // Assert
        Assert.Equal("spec", whileCamera.Field);
        Assert.Empty(_product.Edits);
    }

    [Fact]
    public void ApplyImportedValues_ShouldKeepEditedValuesAndUpdateTheRest()
    {
        // Arrange
        Edit(p => p.Price = 17.99m);

        // Act
        _product.ApplyImportedValues("New name", 21.99m, "RDQ", 34m, [new ProductAttributeModel("Material", "Steel")]);

        // Assert
        Assert.Equal(17.99m, _product.Price);
        Assert.Equal("21.99", Assert.Single(_product.Edits).ImportedValue);
        Assert.Equal("New name", _product.Name);
        Assert.Equal("RDQ", _product.Manufacturer);
        Assert.Equal(34m, _product.WeightGrams);
        Assert.Equal("Steel", Assert.Single(_product.Attributes).Value);
    }

    [Fact]
    public void MergeImportedSpec_WhenOneValueIsEdited_ShouldKeepItAndUpdateTheRest()
    {
        // Arrange
        Edit(p => p.Spec = MotorSpec(1950, 1700));

        // Act
        ComponentSpec? merged = _product.MergeImportedSpec(MotorSpec(2000, 1650));

        // Assert
        MotorSpec spec = Assert.IsType<MotorSpec>(merged);
        Assert.Equal(2000, spec.Kv);
        Assert.Equal(1700, spec.MaxThrustGrams);
        Assert.Equal(MountPattern.M16x16, spec.MountPattern);
        Assert.Equal("1650", Assert.Single(_product.Edits).ImportedValue);
    }

    [Fact]
    public void MergeImportedSpec_WhenWholeSpecIsEdited_ShouldReturnNullAndRememberTheImportedSpec()
    {
        // Arrange
        _product.Spec = null;
        Edit(p => p.Spec = MotorSpec(1950, 1700));

        // Act
        ComponentSpec? merged = _product.MergeImportedSpec(MotorSpec(2000, null));

        // Assert
        Assert.Null(merged);
        Assert.Contains("\"kv\":2000", Assert.Single(_product.Edits).ImportedValue);
    }

    private void Edit(Action<Product> change)
    {
        JsonObject before = _product.ReadImportableValues();
        change(_product);
        _product.RecordEdits(before);
    }

    private static MotorSpec MotorSpec(int kv, int? maxThrustGrams) => new()
    {
        StatorSize = "2207",
        Kv = kv,
        MountPattern = MountPattern.M16x16,
        MinCells = 6,
        MaxCells = 6,
        MaxThrustGrams = maxThrustGrams
    };
}
