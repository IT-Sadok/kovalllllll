using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DroneBuilder.Infrastructure.Migrations;

/// <inheritdoc />
public partial class ReserveStockForOrders : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        // Carts no longer hold stock, so whatever they hold now goes back to the warehouse.
        migrationBuilder.Sql(
            """
            UPDATE "WarehouseItems" AS wi
            SET "Quantity" = wi."Quantity" + held."Quantity"
            FROM (
                SELECT "ProductId", SUM("Quantity") AS "Quantity"
                FROM "CartItems"
                GROUP BY "ProductId"
            ) AS held
            WHERE held."ProductId" = wi."ProductId";
            """);

        migrationBuilder.DropIndex(
            name: "IX_CartItems_ReservedAt",
            table: "CartItems");

        migrationBuilder.DropColumn(
            name: "ReservedAt",
            table: "CartItems");

        // Orders that are already waiting for payment get the full 30 minutes from now. The scaffolded
        // DateTime.MinValue would cancel all of them on the first sweep after deployment.
        migrationBuilder.AddColumn<DateTime>(
            name: "PaymentDueAt",
            table: "Orders",
            type: "timestamp with time zone",
            nullable: false,
            defaultValueSql: "NOW() + INTERVAL '30 minutes'");

        // The value always comes from the entity, so the column keeps no default of its own.
        migrationBuilder.Sql("""ALTER TABLE "Orders" ALTER COLUMN "PaymentDueAt" DROP DEFAULT;""");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        // The previous version returns the quantity of every cart item to stock, and these items never took any.
        migrationBuilder.Sql("""DELETE FROM "CartItems";""");

        migrationBuilder.DropColumn(
            name: "PaymentDueAt",
            table: "Orders");

        migrationBuilder.AddColumn<DateTime>(
            name: "ReservedAt",
            table: "CartItems",
            type: "timestamp with time zone",
            nullable: false,
            defaultValueSql: "NOW()");

        migrationBuilder.Sql("""ALTER TABLE "CartItems" ALTER COLUMN "ReservedAt" DROP DEFAULT;""");

        migrationBuilder.CreateIndex(
            name: "IX_CartItems_ReservedAt",
            table: "CartItems",
            column: "ReservedAt");
    }
}
