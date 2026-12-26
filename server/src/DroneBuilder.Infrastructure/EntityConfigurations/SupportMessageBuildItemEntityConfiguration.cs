using DroneBuilder.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DroneBuilder.Infrastructure.EntityConfigurations;

public class SupportMessageBuildItemEntityConfiguration : IEntityTypeConfiguration<SupportMessageBuildItem>
{
    public void Configure(EntityTypeBuilder<SupportMessageBuildItem> builder)
    {
        builder.HasKey(i => i.Id);

        builder.Property(i => i.Quantity)
            .IsRequired();

        builder.HasOne(i => i.Product)
            .WithMany()
            .HasForeignKey(i => i.ProductId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(i => new { i.MessageId, i.ProductId })
            .IsUnique();
    }
}
