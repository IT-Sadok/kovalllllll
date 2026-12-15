using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace DroneBuilder.Infrastructure.Migrations;

/// <inheritdoc />
public partial class SupportChat : Migration
{
    /// <inheritdoc />
    protected override void Up(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.CreateTable(
            name: "SupportConversations",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                UserId = table.Column<Guid>(type: "uuid", nullable: false),
                AssignedToId = table.Column<Guid>(type: "uuid", nullable: true),
                IsClosed = table.Column<bool>(type: "boolean", nullable: false),
                ClosedById = table.Column<Guid>(type: "uuid", nullable: true),
                LastMessageAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                CustomerReadAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                AdminReadAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_SupportConversations", x => x.Id);
                table.ForeignKey(
                    name: "FK_SupportConversations_AspNetUsers_AssignedToId",
                    column: x => x.AssignedToId,
                    principalTable: "AspNetUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.SetNull);
                table.ForeignKey(
                    name: "FK_SupportConversations_AspNetUsers_ClosedById",
                    column: x => x.ClosedById,
                    principalTable: "AspNetUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.SetNull);
                table.ForeignKey(
                    name: "FK_SupportConversations_AspNetUsers_UserId",
                    column: x => x.UserId,
                    principalTable: "AspNetUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateTable(
            name: "SupportMessages",
            columns: table => new
            {
                Id = table.Column<Guid>(type: "uuid", nullable: false),
                ConversationId = table.Column<Guid>(type: "uuid", nullable: false),
                FromAdmin = table.Column<bool>(type: "boolean", nullable: false),
                AdminId = table.Column<Guid>(type: "uuid", nullable: true),
                Text = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: false),
                ProductId = table.Column<Guid>(type: "uuid", nullable: true),
                CreatedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
            },
            constraints: table =>
            {
                table.PrimaryKey("PK_SupportMessages", x => x.Id);
                table.ForeignKey(
                    name: "FK_SupportMessages_AspNetUsers_AdminId",
                    column: x => x.AdminId,
                    principalTable: "AspNetUsers",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.SetNull);
                table.ForeignKey(
                    name: "FK_SupportMessages_Products_ProductId",
                    column: x => x.ProductId,
                    principalTable: "Products",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.SetNull);
                table.ForeignKey(
                    name: "FK_SupportMessages_SupportConversations_ConversationId",
                    column: x => x.ConversationId,
                    principalTable: "SupportConversations",
                    principalColumn: "Id",
                    onDelete: ReferentialAction.Cascade);
            });

        migrationBuilder.CreateIndex(
            name: "IX_SupportConversations_AssignedToId",
            table: "SupportConversations",
            column: "AssignedToId");

        migrationBuilder.CreateIndex(
            name: "IX_SupportConversations_ClosedById",
            table: "SupportConversations",
            column: "ClosedById");

        migrationBuilder.CreateIndex(
            name: "IX_SupportConversations_LastMessageAt",
            table: "SupportConversations",
            column: "LastMessageAt");

        migrationBuilder.CreateIndex(
            name: "IX_SupportConversations_UserId",
            table: "SupportConversations",
            column: "UserId",
            unique: true);

        migrationBuilder.CreateIndex(
            name: "IX_SupportMessages_AdminId",
            table: "SupportMessages",
            column: "AdminId");

        migrationBuilder.CreateIndex(
            name: "IX_SupportMessages_ConversationId_CreatedAt",
            table: "SupportMessages",
            columns: new[] { "ConversationId", "CreatedAt" });

        migrationBuilder.CreateIndex(
            name: "IX_SupportMessages_ProductId",
            table: "SupportMessages",
            column: "ProductId");
    }

    /// <inheritdoc />
    protected override void Down(MigrationBuilder migrationBuilder)
    {
        migrationBuilder.DropTable(
            name: "SupportMessages");

        migrationBuilder.DropTable(
            name: "SupportConversations");
    }
}
