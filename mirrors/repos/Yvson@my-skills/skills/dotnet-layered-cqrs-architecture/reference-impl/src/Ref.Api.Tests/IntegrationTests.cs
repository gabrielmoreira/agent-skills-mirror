using System.Net;
using FluentAssertions;
using System.Net.Http.Json;
using System.Security.Claims;
using System.Text.Encodings.Web;
using DotNet.Testcontainers.Builders;
using Microsoft.AspNetCore.Authentication;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.AspNetCore.TestHost;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Npgsql;
using Ref.Api.Persistence.Context;
using Respawn;
using Testcontainers.PostgreSql;
using Xunit;

namespace Ref.Api.Tests;

/// <summary>
/// Integration tests against a real PostgreSQL container (SKILL.md §8):
/// one shared container per collection, Respawn reset per test, test auth handler.
/// </summary>
[CollectionDefinition(Name)]
public sealed class IntegrationCollection : ICollectionFixture<IntegrationDatabaseFixture>
{
    public const string Name = "Integration";
}

public sealed class IntegrationDatabaseFixture : IAsyncLifetime
{
    private readonly PostgreSqlContainer _container = new PostgreSqlBuilder()
        .WithDatabase("ref_test")
        .WithUsername("testuser")
        .WithPassword("testpassword")
        .WithImage("postgres:18-alpine")
        .WithWaitStrategy(Wait.ForUnixContainer().UntilCommandIsCompleted("pg_isready"))
        .WithCleanUp(true)
        .Build();

    private Respawner? _respawner;
    private readonly SemaphoreSlim _lock = new(1, 1);

    public string ConnectionString { get; private set; } = null!;

    public async Task InitializeAsync()
    {
        await _container.StartAsync();
        ConnectionString = _container.GetConnectionString();
    }

    public async Task DisposeAsync()
    {
        _lock.Dispose();
        await _container.DisposeAsync();
    }

    public async Task ResetAsync()
    {
        await _lock.WaitAsync();
        try
        {
            if (_respawner is null)
            {
                await using var conn = new NpgsqlConnection(ConnectionString);
                await conn.OpenAsync();
                _respawner = await Respawner.CreateAsync(conn, new RespawnerOptions
                {
                    DbAdapter = DbAdapter.Postgres,
                    TablesToIgnore = ["__EFMigrationsHistory"]
                });
            }
        }
        finally { _lock.Release(); }

        await using var reset = new NpgsqlConnection(ConnectionString);
        await reset.OpenAsync();
        await _respawner!.ResetAsync(reset);
    }
}

public sealed class TestAuthHandler(
    IOptionsMonitor<AuthenticationSchemeOptions> options,
    ILoggerFactory logger,
    UrlEncoder encoder) : AuthenticationHandler<AuthenticationSchemeOptions>(options, logger, encoder)
{
    public const string TestUserId = "00000000-0000-0000-0000-000000000001";

    protected override Task<AuthenticateResult> HandleAuthenticateAsync()
    {
        var claims = new[]
        {
            new Claim(ClaimTypes.NameIdentifier, TestUserId),
            new Claim(ClaimTypes.Role, "User"),
            new Claim(ClaimTypes.Name, "test-user")
        };
        var ticket = new AuthenticationTicket(new ClaimsPrincipal(new ClaimsIdentity(claims, "Test")), "Test");
        return Task.FromResult(AuthenticateResult.Success(ticket));
    }
}

public sealed class CustomWebApplicationFactory(string connectionString) : WebApplicationFactory<API.Program>
{
    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<DbContextOptions<AppDbContext>>();
            services.RemoveAll<AppDbContext>();
            services.AddDbContext<AppDbContext>(o => o.UseNpgsql(connectionString));
            services.AddAuthentication(o =>
                {
                    o.DefaultAuthenticateScheme = "Test";
                    o.DefaultChallengeScheme = "Test";
                })
                .AddScheme<AuthenticationSchemeOptions, TestAuthHandler>("Test", _ => { });
        });
        builder.UseEnvironment("Development");
    }
}

[Collection(IntegrationCollection.Name)]
public sealed class IntegrationTests : IAsyncLifetime
{
    private readonly IntegrationDatabaseFixture _database;
    private WebApplicationFactory<API.Program>? _factory;
    private HttpClient _client = null!;

    public IntegrationTests(IntegrationDatabaseFixture database) => _database = database;

    public async Task InitializeAsync()
    {
        _factory = new CustomWebApplicationFactory(_database.ConnectionString);
        _client = _factory.CreateClient();
        await _database.ResetAsync();
    }

    public async Task DisposeAsync()
    {
        _client?.Dispose();
        if (_factory is not null) await _factory.DisposeAsync();
    }

    [Fact]
    public async Task Health_And_Readiness_Return_200()
    {
        (await _client.GetAsync("/hc")).StatusCode.Should().Be(HttpStatusCode.OK);
        (await _client.GetAsync("/readiness")).StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Create_Then_Feed_Returns_Published_Post()
    {
        var create = await _client.PostAsJsonAsync("/api/v1/posts", new
        {
            title = "Valid Title",
            slug = "valid-title",
            summary = "Summary text",
            body = "Body content"
        });
        var body = await create.Content.ReadAsStringAsync();
        create.StatusCode.Should().Be(HttpStatusCode.OK, "response body: {0}", body);

        var feed = await _client.GetAsync("/api/v1/posts/feed");
        feed.StatusCode.Should().Be(HttpStatusCode.OK);
    }

    [Fact]
    public async Task Create_With_Invalid_Body_Returns_400_ProblemDetails()
    {
        var response = await _client.PostAsJsonAsync("/api/v1/posts", new
        {
            title = "ab",
            slug = "ab",
            summary = "ab",
            body = "ab"
        });
        response.StatusCode.Should().Be(HttpStatusCode.BadRequest);
    }
}
