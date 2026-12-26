using DroneBuilder.Application.Features.Products;
using FluentValidation.Results;

namespace DroneBuilder.Application.Tests.Features.Products;

public class ProductAttributesValidatorTests
{
    private readonly ProductAttributesValidator _validator = new();

    [Fact]
    public void Validate_WhenAttributesAreValid_ShouldPass()
    {
        // Arrange
        List<ProductAttributeModel> attributes =
            [new ProductAttributeModel("Wheelbase", "226 mm"), new ProductAttributeModel("Material", "Carbon")];

        // Act
        ValidationResult result = _validator.Validate(attributes);

        // Assert
        Assert.True(result.IsValid);
    }

    [Fact]
    public void Validate_WhenNamesDifferOnlyByCaseOrSpaces_ShouldFail()
    {
        // Arrange
        List<ProductAttributeModel> attributes =
            [new ProductAttributeModel("Weight", "32 g"), new ProductAttributeModel(" weight ", "33 g")];

        // Act
        ValidationResult result = _validator.Validate(attributes);

        // Assert
        Assert.False(result.IsValid);
    }

    [Fact]
    public void Validate_WhenNameOrValueIsEmpty_ShouldFail()
    {
        // Arrange
        List<ProductAttributeModel> attributes =
            [new ProductAttributeModel("", "226 mm"), new ProductAttributeModel("Material", "")];

        // Act
        ValidationResult result = _validator.Validate(attributes);

        // Assert
        Assert.Equal(2, result.Errors.Count);
    }

    [Fact]
    public void Validate_WhenMoreThanFiftyAttributes_ShouldFail()
    {
        // Arrange
        List<ProductAttributeModel> attributes =
            Enumerable.Range(0, 51).Select(i => new ProductAttributeModel($"Name {i}", "Value")).ToList();

        // Act
        ValidationResult result = _validator.Validate(attributes);

        // Assert
        Assert.False(result.IsValid);
    }
}
