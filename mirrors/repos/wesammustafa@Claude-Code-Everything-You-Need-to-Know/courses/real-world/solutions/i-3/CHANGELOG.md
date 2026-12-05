# Changelog

What changed in the back office, one line for each change, newest first. The changelog skill writes each line from the diff, and Sam reads it before the commit.

## Unreleased

- `notes/slot-crash.md` says why the slot list crashed on Saturday's orders: an order for 12:00, which isn't one of Saturday's slots. The changelog skill now runs on cheaper settings, since Sam reads its line before each commit.
