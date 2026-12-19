using FluentValidation;
using MediatR;

namespace Ref.Api.Application.Shared.Behavior;

/// <summary>Runs all validators in parallel; invalid input never reaches the handler (SKILL.md §7).</summary>
public sealed class ValidationBehavior<TRequest, TResponse>(IEnumerable<IValidator<TRequest>> validators)
    : IPipelineBehavior<TRequest, TResponse>
    where TRequest : IRequest<TResponse>
{
    public async Task<TResponse> Handle(TRequest request, RequestHandlerDelegate<TResponse> next, CancellationToken cancellationToken)
    {
        if (!validators.Any()) return await next();

        var context = new ValidationContext<TRequest>(request);
        var results = await Task.WhenAll(validators.Select(v => v.ValidateAsync(context, cancellationToken)));
        var failures = results.Where(r => r.Errors.Count > 0).SelectMany(r => r.Errors).ToList();
        if (failures.Count > 0) throw new FluentValidation.ValidationException(failures);

        return await next();
    }
}
