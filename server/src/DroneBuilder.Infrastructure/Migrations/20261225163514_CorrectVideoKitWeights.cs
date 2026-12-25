using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DroneBuilder.Infrastructure.Migrations;

/// <inheritdoc />
public partial class CorrectVideoKitWeights : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        // Some video transmitters (6) were imported with the weight of their antenna or with no weight.
        // Their stored description has the right one, in the line for the unit with its camera.
        migrationBuilder.Sql("""
            UPDATE "Products" AS p
            SET "WeightGrams" = substring(a."Value" from '(\d*\.?\d+)\s*g\M')::numeric
            FROM "ProductAttributes" AS a
            WHERE a."ProductId" = p."Id"
              AND p."Category" = 6
              AND p."ExternalSource" = 'racedayquads'
              AND regexp_replace(lower(a."Name"), '[^a-z0-9]', '', 'g') ~ 'camera(module)?included'
              AND a."Value" ~ '\d\s*g\M';
            """);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        // The old weights were wrong, so there is nothing to restore.
    }
}
