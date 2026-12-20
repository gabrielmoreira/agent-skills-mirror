// domain/value-object/slug.ts (SKILL.md §3.1 sketch)
import { DomainError } from "../errors.js";

function slugify(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9-]/g, "")
    .replace(/-{2,}/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** Immutable, validated Slug value object. */
export class Slug {
  private constructor(private readonly _value: string) {
    if (_value.length < 3 || _value.length > 255 || _value !== slugify(_value)) {
      throw new DomainError(`Invalid slug: ${_value}`);
    }
  }
  static of(raw: string): Slug {
    return new Slug(slugify(raw));
  }
  static fromExisting(value: string): Slug {
    return new Slug(value);
  }
  get value(): string {
    return this._value;
  }
  equals(other: Slug): boolean {
    return this._value === other._value;
  }
  toString(): string {
    return this._value;
  }
}
