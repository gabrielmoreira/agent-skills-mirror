using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Ref.Api.Domain;

namespace Ref.Api.Application.Shared.Exceptions;

/// <summary>
/// Translates exceptions to ProblemDetails once (SKILL.md §7):
/// validation → 400 (403 if any error code is Forbidden), DomainException → 400, else 500.
/// </summary>
public sealed class GlobalExceptionHandler : Microsoft.AspNetCore.Diagnostics.IExceptionHandler
{
    public async ValueTask<bool> TryHandleAsync(HttpContext httpContext, Exception exception, CancellationToken cancellationToken)
    {
        var problem = new ProblemDetails { Instance = httpContext.Request.Path };

        switch (exception)
        {
            case FluentValidation.ValidationException fluent:
                var errors = fluent.Errors.Select(e => e.ErrorMessage).ToList();
                var forbidden = fluent.Errors.Any(e => e.ErrorCode == "Forbidden");
                problem.Title = forbidden ? "Access denied." : "One or more validation errors occurred.";
                problem.Type = forbidden
                    ? "https://tools.ietf.org/html/rfc7231#section-6.5.3"
                    : "https://tools.ietf.org/html/rfc7231#section-6.5.1";
                httpContext.Response.StatusCode = forbidden ? StatusCodes.Status403Forbidden : StatusCodes.Status400BadRequest;
                problem.Extensions["errors"] = errors;
                break;
            case DomainException domain:
                problem.Title = domain.Message;
                problem.Type = "https://tools.ietf.org/html/rfc7231#section-6.5.1";
                httpContext.Response.StatusCode = StatusCodes.Status400BadRequest;
                break;
            default:
                problem.Title = exception.Message;
                httpContext.Response.StatusCode = StatusCodes.Status500InternalServerError;
                break;
        }

        problem.Status = httpContext.Response.StatusCode;
        await httpContext.Response.WriteAsJsonAsync(problem, cancellationToken);
        return true;
    }
}
