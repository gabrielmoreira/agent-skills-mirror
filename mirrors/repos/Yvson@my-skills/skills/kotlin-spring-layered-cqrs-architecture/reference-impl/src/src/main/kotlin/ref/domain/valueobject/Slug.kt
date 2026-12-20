package ref.domain.valueobject

import ref.domain.DomainException

/** Validated, immutable Slug value object (SKILL.md §3.1). */
@JvmInline
value class Slug private constructor(val value: String) {

    init {
        require(value.length in 3..255 && value == slugify(value)) {
            throw DomainException("Invalid slug: $value")
        }
    }

    companion object {
        fun of(raw: String): Slug = Slug(slugify(raw))

        fun fromExisting(value: String): Slug = Slug(value)

        private fun slugify(raw: String): String =
            raw.lowercase().trim()
                .replace(Regex("\\s+"), "-")
                .replace(Regex("[^a-z0-9\\-]"), "")
                .replace(Regex("-{2,}"), "-")
                .trim('-')
    }

    override fun toString(): String = value
}
