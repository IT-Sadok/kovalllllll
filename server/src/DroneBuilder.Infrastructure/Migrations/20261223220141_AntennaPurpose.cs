using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DroneBuilder.Infrastructure.Migrations;

/// <inheritdoc />
public partial class AntennaPurpose : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<int>(
            name: "Purpose",
            table: "ComponentSpecs",
            type: "integer",
            nullable: true);

        // Antennas (9) name their frequency: 5.8 GHz is for video (0), 2.4 GHz and 900 MHz are for radio control (1).
        // An antenna without a frequency in its name stays NULL, which means the purpose is unknown.
        migrationBuilder.Sql("""
            UPDATE "ComponentSpecs" AS s
            SET "Purpose" = CASE WHEN p."Name" ~* '5\.8 ?GHz' THEN 0 ELSE 1 END
            FROM "Products" AS p
            WHERE p."Id" = s."ProductId" AND s."Type" = 9
              AND p."Name" ~* '(5\.8|2\.4) ?GHz|(868|900|915) ?MHz';
            """);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "Purpose",
            table: "ComponentSpecs");
    }
}
