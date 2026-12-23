using DroneBuilder.Application.Features.Images;
using DroneBuilder.Domain.Entities;
namespace DroneBuilder.Application.Features.Products;

public class ProductModel
{
    public Guid Id { get; set; }
    public string Name { get; set; } = string.Empty;
    public decimal Price { get; set; }
    public ProductCategory Category { get; set; }
    public string? Manufacturer { get; set; }
    public decimal? WeightGrams { get; set; }
    public Guid? GroupId { get; set; }
    public string? VariantName { get; set; }
    public string? SourceUrl { get; set; }
    public bool NeedsReview { get; set; }
    public ICollection<ProductAttributeModel> Attributes { get; set; } = [];
    public ICollection<ImageModel> Images { get; set; } = [];
    public int StockQuantity { get; set; }
    public decimal? AverageRating { get; set; }
    public int ReviewCount { get; set; }
    public ComponentSpecModel? Spec { get; set; }
    public ProductGroupModel? Group { get; set; }
    public IReadOnlyList<string> MatchedSpecs { get; set; } = [];
}
