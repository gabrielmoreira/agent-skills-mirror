//! Slug value object (SKILL.md §3.1 sketch).

use crate::errors::DomainError;

/// Immutable, validated slug.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Slug {
    value: String,
}

fn slugify(raw: &str) -> String {
    let lowered = raw.trim().to_lowercase();
    let mut out = String::with_capacity(lowered.len());
    let mut last_dash = false;
    for ch in lowered.chars() {
        if ch.is_whitespace() {
            if !out.is_empty() && !last_dash {
                out.push('-');
                last_dash = true;
            }
        } else if ch.is_ascii_alphanumeric() || ch == '-' {
            if ch == '-' {
                if last_dash {
                    continue;
                }
                last_dash = true;
            } else {
                last_dash = false;
            }
            out.push(ch);
        }
    }
    out.trim_matches('-').to_string()
}

fn validate(v: &str) -> Result<(), DomainError> {
    if v.len() < 3 || v.len() > 255 || v != slugify(v) {
        return Err(DomainError::InvalidSlug(v.to_string()));
    }
    Ok(())
}

impl Slug {
    /// Slugifies then validates.
    pub fn of(raw: &str) -> Result<Self, DomainError> {
        let v = slugify(raw);
        validate(&v)?;
        Ok(Self { value: v })
    }

    /// Validates without slugifying.
    pub fn from_existing(value: &str) -> Result<Self, DomainError> {
        validate(value)?;
        Ok(Self {
            value: value.to_string(),
        })
    }

    /// Inner value.
    pub fn value(&self) -> &str {
        &self.value
    }

    /// Value equality.
    pub fn equals(&self, other: &Slug) -> bool {
        self.value == other.value
    }
}

impl std::fmt::Display for Slug {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        write!(f, "{}", self.value)
    }
}
