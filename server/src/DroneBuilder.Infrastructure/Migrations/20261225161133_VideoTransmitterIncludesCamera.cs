using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DroneBuilder.Infrastructure.Migrations;

/// <inheritdoc />
public partial class VideoTransmitterIncludesCamera : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<bool>(
            name: "IncludesCamera",
            table: "ComponentSpecs",
            type: "boolean",
            nullable: true);

        // Every video transmitter (6) needs a value, because the property is not nullable.
        // The importer reads the same lines of the description, so existing products don't have to wait for an import.
        migrationBuilder.Sql("""
            UPDATE "ComponentSpecs" AS s
            SET "IncludesCamera" = EXISTS (
                SELECT 1 FROM "ProductAttributes" AS a
                WHERE a."ProductId" = s."ProductId"
                  AND regexp_replace(lower(a."Name"), '[^a-z0-9]', '', 'g') ~ 'imagesensor|fov|fieldofview')
            WHERE s."Type" = 6;
            """);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropColumn(
            name: "IncludesCamera",
            table: "ComponentSpecs");
    }
}
