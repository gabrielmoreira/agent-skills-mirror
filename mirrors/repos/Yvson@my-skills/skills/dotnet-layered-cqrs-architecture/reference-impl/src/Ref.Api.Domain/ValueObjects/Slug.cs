using System.Text.RegularExpressions;

namespace Ref.Api.Domain.ValueObjects;

/// <summary>Validated, immutable slug value object (SKILL.md §3.1).</summary>
public sealed record Slug
{
    public string Value { get; }

    private Slug(string value) => Value = value;

    public static Slug Create(string raw)
    {
        ArgumentNullException.ThrowIfNull(raw);
        var value = Slugify(raw);
        if (value.Length is < 3 or > 255)
            throw new DomainException($"Slug '{raw}' must be 3-255 characters after normalization.");
        return new Slug(value);
    }

    public static Slug FromExisting(string value) =>
        value is { Length: >= 3 and <= 255 } && value == Slugify(value)
            ? new Slug(value)
            : throw new DomainException($"'{value}' is not a valid slug.");

    private static string Slugify(string raw)
    {
        var slug = raw.ToLowerInvariant().Trim();
        slug = Regex.Replace(slug, @"\s+", "-");
        slug = Regex.Replace(slug, @"[^a-z0-9\-]", string.Empty);
        slug = Regex.Replace(slug, @"-{2,}", "-");
        return slug.Trim('-');
    }

    public override string ToString() => Value;
}
