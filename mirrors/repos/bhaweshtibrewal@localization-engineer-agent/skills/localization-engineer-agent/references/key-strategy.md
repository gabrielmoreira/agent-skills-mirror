# Key strategy

## Why not key on the source text

If the key is the source text, a small rewording creates a new key and the old translation silently stops showing. If
the key is an opaque id, nobody can tell which strings changed.

## Slug plus hash

`<area>.<short-slug>.<first 6 of a hash of the source text>`, for example `checkout.pay-now.3f9a1c`.

- Reworded source text gets a new hash. The old key becomes an orphan and the audit lists it.
- The slug keeps the key readable in reviews.

## Orphans

- Move orphans to `orphans.json` with their last translation. A reviewer can reuse a good line.
- Delete an orphan only after a release where nothing used it.

## Text that escapes keying

- Strings built by code after load: they request their words at render time.
- Proper nouns and brand names: keep-as-is list.
- Text inside images: track separately, one row per image per language.
