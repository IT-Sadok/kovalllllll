using DroneBuilder.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DroneBuilder.Infrastructure.EntityConfigurations;

public class ProductEditEntityConfiguration : IEntityTypeConfiguration<ProductEdit>
{
    public void Configure(EntityTypeBuilder<ProductEdit> builder)
    {
        builder.ToTable("ProductEdits");

        builder.HasKey(e => new { e.ProductId, e.Field });

        builder.Property(e => e.Field)
            .HasMaxLength(50);

        builder.Property(e => e.ImportedValue)
            .IsRequired();

        builder.HasOne<Product>()
            .WithMany(p => p.Edits)
            .HasForeignKey(e => e.ProductId)
            .OnDelete(DeleteBehavior.Cascade);
    }
}
