using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Ref.Api.Domain.Interfaces;
using Ref.Api.Persistence.Context;
using Ref.Api.Persistence.Repositories;

namespace Ref.Api.Persistence;

/// <summary>Persistence DI (SKILL.md §4.5): env vars (PG*) win over config connection string.</summary>
public static class ServiceExtensions
{
    public static IServiceCollection ConfigurePersistence(this IServiceCollection services, IConfiguration configuration)
    {
        var host = Environment.GetEnvironmentVariable("PGHOST");
        var port = Environment.GetEnvironmentVariable("PGPORT");
        var database = Environment.GetEnvironmentVariable("PGDATABASE");
        var user = Environment.GetEnvironmentVariable("PGUSER");
        var password = Environment.GetEnvironmentVariable("PGPASSWORD");

        var connectionString = new[] { host, port, database, user, password }.Any(string.IsNullOrEmpty)
            ? configuration.GetConnectionString("AppDbContext")
            : $"Host={host};Port={port};Pooling=true;Database={database};User Id={user};Password={password};CommandTimeout=600";

        services.AddDbContext<AppDbContext>(opt => opt.UseNpgsql(connectionString));
        services.AddScoped<IUnitOfWork, UnitOfWork>();
        services.AddScoped<IPostRepository, PostRepository>();
        return services;
    }
}
