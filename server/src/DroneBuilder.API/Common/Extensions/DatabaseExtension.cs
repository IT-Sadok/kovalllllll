using DroneBuilder.Infrastructure;
using DroneBuilder.Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace DroneBuilder.API.Common.Extensions;

public static class DatabaseExtension
{
    public static async Task InitializeDatabaseAsync(this WebApplication app)
    {
        bool applyMigrations = app.Configuration.GetValue<bool>("DatabaseInitialization:ApplyMigrations");
        bool seedIdentity = app.Configuration.GetValue<bool>("DatabaseInitialization:SeedIdentity");
        bool seedDemoData = app.Configuration.GetValue<bool>("DatabaseInitialization:SeedDemoData");

        if (!applyMigrations && !seedIdentity && !seedDemoData)
        {
            return;
        }

        using IServiceScope scope = app.Services.CreateScope();
        IServiceProvider services = scope.ServiceProvider;

        if (applyMigrations)
        {
            ApplicationDbContext dbContext = services.GetRequiredService<ApplicationDbContext>();
            await dbContext.Database.MigrateAsync();
        }

        await IdentitySeeder.SeedRolesAsync(services);

        if (seedIdentity)
        {
            await IdentitySeeder.SeedUsersAsync(services, app.Configuration);
        }

        if (seedDemoData)
        {
            await DemoDataSeeder.SeedAsync(services.GetRequiredService<ApplicationDbContext>());
        }
    }
}
