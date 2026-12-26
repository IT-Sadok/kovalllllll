using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DroneBuilder.Infrastructure.Migrations;

/// <inheritdoc />
public partial class StockChanges : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "StockChanges",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                WarehouseItemId = table.Column<Guid>(type: "uuid", nullable: false),
                Change = table.Column<int>(type: "integer", nullable: false),
                QuantityAfter = table.Column<int>(type: "integer", nullable: false),
                Reason = table.Column<int>(type: "integer", nullable: false),
                OrderId = table.Column<Guid>(type: "uuid", nullable: true),
                AdminId = table.Column<Guid>(type: "uuid", nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_StockChanges", x => x.Id);
                table.ForeignKey(
                    name: "FK_StockChanges_AspNetUsers_AdminId",
                    column: x => x.AdminId,
                    principalTable: "AspNetUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.SetNull);
                table.ForeignKey(
                    name: "FK_StockChanges_Orders_OrderId",
                    column: x => x.OrderId,
                    principalTable: "Orders",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.SetNull);
                table.ForeignKey(
                    name: "FK_StockChanges_WarehouseItems_WarehouseItemId",
                    column: x => x.WarehouseItemId,
                    principalTable: "WarehouseItems",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_StockChanges_AdminId",
            table: "StockChanges",
            column: "AdminId");

        migrationBuilder.CreateIndex(
            name: "IX_StockChanges_OrderId",
            table: "StockChanges",
            column: "OrderId");

        migrationBuilder.CreateIndex(
            name: "IX_StockChanges_WarehouseItemId_CreatedAt",
            table: "StockChanges",
            columns: new[] { "WarehouseItemId", "CreatedAt" });
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "StockChanges");
    }
}
