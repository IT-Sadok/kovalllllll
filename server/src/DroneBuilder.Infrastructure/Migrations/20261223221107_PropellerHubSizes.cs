using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DroneBuilder.Infrastructure.Migrations;

/// <inheritdoc />
public partial class PropellerHubSizes : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<List<decimal>>(
            name: "HubSizesMm",
            table: "ComponentSpecs",
            type: "numeric(4,1)[]",
            nullable: true);

        // Propellers (2) move their single hub into the list. An empty list means the hub is unknown.
        // Hubs that fit both 5 and 1.5 mm shafts were stored as unknown, and only the name lists both sizes.
        migrationBuilder.Sql("""
            UPDATE "ComponentSpecs"
            SET "HubSizesMm" = array_remove(ARRAY["HubMm"], NULL)
            WHERE "Type" = 2;

            UPDATE "ComponentSpecs" AS s
            SET "HubSizesMm" = ARRAY[5, 1.5]
            FROM "Products" AS p
            WHERE p."Id" = s."ProductId" AND s."Type" = 2 AND s."HubMm" IS NULL
              AND p."Name" ~* '5 ?mm ?[&/] ?1\.5 ?mm';
            """);

        migrationBuilder.DropColumn(
            name: "HubMm",
            table: "ComponentSpecs");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<decimal>(
            name: "HubMm",
            table: "ComponentSpecs",
            type: "numeric(4,1)",
            precision: 4,
            scale: 1,
            nullable: true);

        migrationBuilder.Sql("""
            UPDATE "ComponentSpecs"
            SET "HubMm" = "HubSizesMm"[1]
            WHERE "Type" = 2 AND cardinality("HubSizesMm") = 1;
            """);

        migrationBuilder.DropColumn(
            name: "HubSizesMm",
            table: "ComponentSpecs");
    }
}
