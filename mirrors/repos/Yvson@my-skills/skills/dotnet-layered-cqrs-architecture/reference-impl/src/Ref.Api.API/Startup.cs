using Asp.Versioning;
using Microsoft.AspNetCore.Diagnostics.HealthChecks;
using Microsoft.OpenApi.Models;
using Swashbuckle.AspNetCore.Annotations;
using Ref.Api.Application.Services;
using Ref.Api.Persistence;
using Ref.Api.Persistence.Context;

namespace Ref.Api.API;

/// <summary>
/// Registration + pipeline ONLY (SKILL.md §4.2). Layer services are registered
/// exclusively via layer-owned extensions — never inline here.
/// </summary>
public class Startup(IWebHostEnvironment env, IConfiguration configuration, ILogger<Startup> logger)
{
    public IConfiguration Configuration { get; } = configuration;
    public IWebHostEnvironment CurrentEnvironment { get; } = env;
    public ILogger<Startup> Logger { get; } = logger;

    public void ConfigureServices(IServiceCollection services)
    {
        // 1. Layer-owned extensions first (each layer registers its own services).
        services.ConfigurePersistence(Configuration);
        services.ConfigureApplication();

        // 2. Host-level services.
        services.AddHttpContextAccessor();
        services.AddHealthChecks();
        services.AddControllers()
            .AddJsonOptions(o => o.JsonSerializerOptions.ReferenceHandler = System.Text.Json.Serialization.ReferenceHandler.IgnoreCycles);
        services.Configure<RouteOptions>(o => { o.LowercaseUrls = true; o.LowercaseQueryStrings = true; });
        services.AddEndpointsApiExplorer();

        // 3. API-surface services: Swagger + versioning.
        services.AddSwaggerGen(c =>
        {
            c.EnableAnnotations();
            c.SwaggerDoc("v1", new OpenApiInfo { Title = "Ref API", Version = "v1" });
            var xmlFile = $"{System.Reflection.Assembly.GetExecutingAssembly().GetName().Name}.xml";
            c.IncludeXmlComments(Path.Combine(AppContext.BaseDirectory, xmlFile));
        });
        services.AddApiVersioning(o =>
            {
                o.DefaultApiVersion = new ApiVersion(1);
                o.ReportApiVersions = true;
                o.AssumeDefaultVersionWhenUnspecified = true;
                o.ApiVersionReader = ApiVersionReader.Combine(
                    new UrlSegmentApiVersionReader(),
                    new HeaderApiVersionReader("X-Api-Version"));
            })
            .AddMvc()
            .AddApiExplorer(o => { o.GroupNameFormat = "'v'V"; o.SubstituteApiVersionInUrl = true; });
    }

    public void Configure(IApplicationBuilder app, IWebHostEnvironment env, AppDbContext appDbContext)
    {
        if (env.IsDevelopment() || env.IsEnvironment(Program.DockerDevEnvironmentName))
            app.UseDeveloperExceptionPage();
        if (env.IsDevelopment())
        {
            app.UseSwagger();
            app.UseSwaggerUI(c => c.SwaggerEndpoint("/swagger/v1/swagger.json", "Ref API V1"));
        }

        app.UseExceptionHandler();
        app.UseRouting();
        app.UseAuthentication();
        app.UseAuthorization();
        app.UseEndpoints(endpoints =>
        {
            endpoints.MapControllers();
            endpoints.MapHealthChecks("/hc", new HealthCheckOptions { Predicate = _ => true });
            endpoints.MapHealthChecks("/readiness", new HealthCheckOptions { Predicate = r => r.Name.Contains("self") });
        });

        Logger.LogInformation("Applying migrations...");
        appDbContext.ApplyMigrations();
        Logger.LogInformation("Database has been successfully migrated");
    }
}
