# Claims and evidence

Hardening advice often arrives as a short video or a post with a dramatic number. Treat it like this:

| Kind | How to treat it |
|---|---|
| The principle (for example "check ownership on every object") | Check it against a standard such as the OWASP API Top 10 or a cheat sheet. If it matches, use it. |
| A number ("a big bill overnight", "a fixed daily limit") | An illustration until a source confirms it. Never copy it into config as a recommendation. |
| A history claim ("company X was hacked by a photo") | Look up the public advisory or CVE. The event may be real while the mechanism told is wrong. |

## Worked example

A popular claim says a code hosting product was breached by "a single photo dropped into an open folder". The
public record (CVE-2021-22205) shows the real cause: an image metadata parser ran on uploaded files and allowed remote
command execution. The lesson changes: patch and sandbox parsers, not only "hide the upload folder".

## Rule

Label each claim Verified, Unverified or Wrong with one line of why, before it shapes a decision.
