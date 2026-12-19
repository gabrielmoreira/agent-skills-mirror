using System.Diagnostics.CodeAnalysis;
using Microsoft.AspNetCore;

namespace Ref.Api.API;

/// <summary>
/// Process bootstrap ONLY (SKILL.md §4.1): culture, host builder, exit codes.
/// No business services, no DbContext, no pipeline ordering here.
/// </summary>
[ExcludeFromCodeCoverage]
public class Program
{
    public static readonly string DockerDevEnvironmentName = "DockerDev";
    public static readonly string Namespace = typeof(Startup).Namespace!;
    public static readonly string AppName = Namespace.Substring(Namespace.LastIndexOf('.', Namespace.LastIndexOf('.') - 1) + 1);

    protected Program() { }

    public static async Task<int> Main(string[] args)
    {
        Thread.CurrentThread.CurrentCulture = new System.Globalization.CultureInfo("en-US");
        Thread.CurrentThread.CurrentUICulture = new System.Globalization.CultureInfo("en-US");

        ILogger<Program>? logger = null;
        try
        {
            var host = CreateWebHostBuilder(args).Build();
            logger = host.Services.GetRequiredService<ILogger<Program>>();
            logger.LogInformation("Starting web host ({ApplicationContext})...", AppName);
            await host.RunAsync();
            return 0;
        }
        catch (Exception ex)
        {
            logger?.LogError(ex, "Program terminated unexpectedly ({ApplicationContext})!", AppName);
            return 1;
        }
    }

    private static IWebHostBuilder CreateWebHostBuilder(string[] args) =>
        WebHost.CreateDefaultBuilder(args)
            .CaptureStartupErrors(false)
            .UseStartup<Startup>()
            .UseContentRoot(Directory.GetCurrentDirectory());
}
