# Live parity and status

## Pre-deploy check against the live site

Run it for every content port or redesign. It fails on any of these, and the result must be 0:

- a page that exists live but not in the build
- a legal page body that is not byte-identical (only approved changes, pinned exactly; key `pinned_pages`)
- any price that differs from the live pricing page
- preview leftovers: localhost links or preview hosts
- robots, title, description or canonical changed outside approved pins
- inline scripts, inline handlers or style attributes (they break a strict content security policy)
- tracker ids not on the site's allowlist (key `tracker_allowlist`)
- status words added by hand
- stale facts replacing true live ones

Never weaken or skip a gate to pass. Change the content so the gate's fact holds.

## One capabilities status file

- Each capability is listed as Live or Rolling out in one data file (key `status_file`). Pages render a small tag from
  it, so shipping means flipping one value with no page edit.
- Each entry carries its source: a merged change, a deploy or a same-day registry read. While rolling, it names the
  release that flips it. Merged but unreleased means rolling.
- The build stops on a missing field. Nobody types a status word on a page.

## Drafting notes never ship

- The build fails on HTML comments, to-confirm markers and placeholder tokens in public output.

## Text inside images

- When positioning changes, check text baked into images (social cards, banners, cover images), not only text
  fields.
