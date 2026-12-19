using Microsoft.EntityFrameworkCore;
using Ref.Api.Domain.Entities.Post;

namespace Ref.Api.Persistence.Context;

public sealed class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<Post> Posts => Set<Post>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(AppDbContext).Assembly);
        base.OnModelCreating(modelBuilder);
    }

    /// <summary>Single-instance convenience (SKILL.md §9.7); scaled-out deploys use a migration job (§13.4).</summary>
    public void ApplyMigrations()
    {
        if (Database.IsRelational() && Database.GetPendingMigrations().Any())
            Database.Migrate();
    }
}
