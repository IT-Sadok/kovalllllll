using DroneBuilder.Domain.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace DroneBuilder.Infrastructure.EntityConfigurations;

public class StockChangeEntityConfiguration : IEntityTypeConfiguration<StockChange>
{
    public void Configure(EntityTypeBuilder<StockChange> builder)
    {
        builder.HasKey(sc => sc.Id);

        builder.HasIndex(sc => new { sc.WarehouseItemId, sc.CreatedAt });

        builder.HasOne(sc => sc.WarehouseItem)
            .WithMany(wi => wi.StockChanges)
            .HasForeignKey(sc => sc.WarehouseItemId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasOne(sc => sc.Order)
            .WithMany()
            .HasForeignKey(sc => sc.OrderId)
            .OnDelete(DeleteBehavior.SetNull);

        builder.HasOne(sc => sc.Admin)
            .WithMany()
            .HasForeignKey(sc => sc.AdminId)
            .OnDelete(DeleteBehavior.SetNull);
    }
}
