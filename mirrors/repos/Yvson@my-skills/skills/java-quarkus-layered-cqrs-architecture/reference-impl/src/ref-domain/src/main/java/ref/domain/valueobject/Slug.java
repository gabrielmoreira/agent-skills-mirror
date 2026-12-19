package ref.domain.valueobject;

import ref.domain.DomainException;

/** Validated, immutable slug value object (SKILL.md §3.1). */
public record Slug(String value) {

    public Slug {
        if (value == null || value.length() < 3 || value.length() > 255 || !value.equals(slugify(value))) {
            throw new DomainException("Invalid slug: " + value);
        }
    }

    public static Slug of(String raw) {
        if (raw == null) throw new DomainException("Slug is required.");
        return new Slug(slugify(raw));
    }

    public static Slug fromExisting(String value) {
        return new Slug(value);
    }

    private static String slugify(String raw) {
        var slug = raw.toLowerCase().trim()
                .replaceAll("\\s+", "-")
                .replaceAll("[^a-z0-9\\-]", "")
                .replaceAll("-{2,}", "-");
        return slug.startsWith("-") ? slug.substring(1) : slug.endsWith("-") ? slug.substring(0, slug.length() - 1) : slug;
    }

    @Override
    public String toString() {
        return value;
    }
}
