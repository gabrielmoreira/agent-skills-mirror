using FluentValidation;
using Ref.Api.Application.Requests.Post;

namespace Ref.Api.Application.Validators.Post;

/// <summary>Mirrors aggregate invariants for early errors; the aggregate remains final authority (SKILL.md §3.1).</summary>
public sealed class CreatePostValidator : AbstractValidator<CreatePostRequest>
{
    public CreatePostValidator()
    {
        RuleFor(x => x.Title).NotEmpty().MinimumLength(3).MaximumLength(255);
        RuleFor(x => x.Slug).NotEmpty().MinimumLength(3).MaximumLength(255);
        RuleFor(x => x.Summary).NotEmpty().MinimumLength(3);
        RuleFor(x => x.Body).NotEmpty().MinimumLength(3);
    }
}
