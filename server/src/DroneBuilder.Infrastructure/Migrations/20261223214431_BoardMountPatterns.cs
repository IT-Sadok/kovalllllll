using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DroneBuilder.Infrastructure.Migrations;

/// <inheritdoc />
public partial class BoardMountPatterns : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<int[]>(
            name: "MountPatterns",
            table: "ComponentSpecs",
            type: "integer[]",
            nullable: true);

        // Flight controllers (3), ESCs (4), video transmitters (6) and stacks (10) move their single mount
        // into the list. An empty list means the mount is unknown. Motors keep the old column.
        migrationBuilder.Sql("""
            UPDATE "ComponentSpecs"
            SET "MountPatterns" = array_remove(ARRAY["MountPattern"], NULL), "MountPattern" = NULL
            WHERE "Type" IN (3, 4, 6, 10);
            """);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.Sql("""
            UPDATE "ComponentSpecs"
            SET "MountPattern" = "MountPatterns"[1]
            WHERE "Type" IN (3, 4, 6, 10);
            """);

        migrationBuilder.DropColumn(
            name: "MountPatterns",
            table: "ComponentSpecs");
    }
}
