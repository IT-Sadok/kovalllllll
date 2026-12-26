using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DroneBuilder.Infrastructure.Migrations;

/// <inheritdoc />
public partial class SupportAttachmentsAndReplyEmails : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.AddColumn<string>(
            name: "BuildName",
            table: "SupportMessages",
            type: "character varying(100)",
            maxLength: 100,
            nullable: true);

        migrationBuilder.AddColumn<Guid>(
            name: "OrderId",
            table: "SupportMessages",
            type: "uuid",
            nullable: true);

        migrationBuilder.AddColumn<DateTime>(
            name: "RepliesEmailedUntil",
            table: "SupportConversations",
            type: "timestamp with time zone",
            nullable: true);

        // Replies sent before this feature must not be emailed when it starts.
        migrationBuilder.Sql("""UPDATE "SupportConversations" SET "RepliesEmailedUntil" = now();""");

        migrationBuilder.CreateTable(
            name: "SupportMessageBuildItems",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                MessageId = table.Column<Guid>(type: "uuid", nullable: false),
                ProductId = table.Column<Guid>(type: "uuid", nullable: false),
                Quantity = table.Column<int>(type: "integer", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_SupportMessageBuildItems", x => x.Id);
                table.ForeignKey(
                    name: "FK_SupportMessageBuildItems_Products_ProductId",
                    column: x => x.ProductId,
                    principalTable: "Products",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
                table.ForeignKey(
                    name: "FK_SupportMessageBuildItems_SupportMessages_MessageId",
                    column: x => x.MessageId,
                    principalTable: "SupportMessages",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_SupportMessages_OrderId",
            table: "SupportMessages",
            column: "OrderId");

        migrationBuilder.CreateIndex(
            name: "IX_SupportMessageBuildItems_MessageId_ProductId",
            table: "SupportMessageBuildItems",
            columns: new[] { "MessageId", "ProductId" },
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_SupportMessageBuildItems_ProductId",
            table: "SupportMessageBuildItems",
            column: "ProductId");

        migrationBuilder.AddForeignKey(
            name: "FK_SupportMessages_Orders_OrderId",
            table: "SupportMessages",
            column: "OrderId",
            principalTable: "Orders",
            principalColumn: "Id",
            onDelete: ReferentialAction.SetNull);
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropForeignKey(
            name: "FK_SupportMessages_Orders_OrderId",
            table: "SupportMessages");

        migrationBuilder.DropTable(
            name: "SupportMessageBuildItems");

        migrationBuilder.DropIndex(
            name: "IX_SupportMessages_OrderId",
            table: "SupportMessages");

        migrationBuilder.DropColumn(
            name: "BuildName",
            table: "SupportMessages");

        migrationBuilder.DropColumn(
            name: "OrderId",
            table: "SupportMessages");

        migrationBuilder.DropColumn(
            name: "RepliesEmailedUntil",
            table: "SupportConversations");
    }
}
