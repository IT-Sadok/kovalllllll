using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DroneBuilder.Infrastructure.Migrations;

/// <inheritdoc />
public partial class RadioBands : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<int[]>(
            name: "Bands",
            table: "ComponentSpecs",
            type: "integer[]",
            nullable: true);

        // Receivers (8) and radios (101) start with an empty list, which means the frequency is unknown.
        migrationBuilder.Sql("""UPDATE "ComponentSpecs" SET "Bands" = '{}' WHERE "Type" IN (8, 101);""");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "Bands",
            table: "ComponentSpecs");
    }
}
