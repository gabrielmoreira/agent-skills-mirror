#!/usr/bin/env python3
"""Check a website page plan (JSON) against the simple-but-deep standard.

Usage:
    python3 site_plan_check.py plan.json [--json]

Exit codes: 0 = no findings, 1 = findings, 2 = the plan could not be read.
Standard library only. No network. The plan format is in references/page-structure.md.
"""
from __future__ import annotations

import json
import re
import sys

MENU_MIN, MENU_MAX = 2, 7
HOME_SECTIONS_MIN, HOME_SECTIONS_MAX = 5, 7
HEADLINE_MAX_WORDS = 9  # "under 10 words"
FIRST_SCREEN_CONCEPTS_MAX = 3

VAGUE_BUTTONS = {"learn more", "read more", "discover", "explore", "find out more", "click here", "get started now"}
STATUS_WORDS = ["coming soon", "early access", "not released", "beta", "waitlist"]
STATUS_PAGE_TYPES = {"pricing", "roadmap"}
HYPE_WORDS = ["best", "#1", "number one", "world's first", "revolutionary", "game-changing", "next-generation",
              "cutting-edge", "seamless", "unified platform", "the only"]
CELL_VALUES = {"yes", "partly", "no", "not stated", "coming"}
TITLE_RE = re.compile(r"^.+ vs .+ - Which .+ fits your .+\? \| An in-depth comparison$")
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")


def _words(text: str) -> list[str]:
    return re.findall(r"[A-Za-z0-9#'][A-Za-z0-9#'\-]*", text or "")


def _has_phrase(text: str, phrase: str) -> bool:
    pattern = r"(?<![A-Za-z0-9])" + re.escape(phrase.lower()) + r"(?![A-Za-z0-9])"
    return re.search(pattern, (text or "").lower()) is not None


def _page_text(page: dict) -> str:
    hero = page.get("hero") or {}
    parts = [page.get("title", ""), hero.get("headline", ""), hero.get("subline", ""), hero.get("button", ""),
             page.get("words", "")]
    return "\n".join(str(p) for p in parts if p)


def check_plan(plan: dict) -> list[dict]:
    """Return a list of findings: {"page", "rule", "message"}."""
    out: list[dict] = []

    def add(page: str, rule: str, message: str) -> None:
        out.append({"page": page, "rule": rule, "message": message})

    menu = plan.get("menu") or []
    if not (MENU_MIN <= len(menu) <= MENU_MAX):
        add("site", "menu-size", f"menu has {len(menu)} items; keep {MENU_MIN} to {MENU_MAX}")

    pages = plan.get("pages") or []
    if not pages:
        add("site", "no-pages", "the plan has no pages")
    rivals = [r for r in (plan.get("rivals") or []) if r]
    avoid = [w for w in (plan.get("avoid_words") or []) if w]
    seen: set[str] = set()

    for page in pages:
        slug = page.get("slug") or "?"
        ptype = (page.get("type") or "page").lower()
        if slug in seen:
            add(slug, "duplicate-slug", "two pages share this slug")
        seen.add(slug)

        for field in ("job", "audience"):
            if not str(page.get(field) or "").strip():
                add(slug, f"missing-{field}", f"every page needs one {field}")

        step = page.get("next_step")
        if isinstance(step, list):
            if len(step) != 1:
                add(slug, "one-next-step", f"page has {len(step)} next steps; keep exactly one")
        elif not str(step or "").strip():
            add(slug, "one-next-step", "page has no next step")

        text = _page_text(page)

        if ptype != "compare":
            for rival in rivals:
                if _has_phrase(text, rival):
                    add(slug, "rival-outside-compare", f"rival '{rival}' is named outside a comparison page")
            for word in HYPE_WORDS + avoid:
                if _has_phrase(text, word):
                    add(slug, "avoid-word", f"uses '{word}'")

        if ptype not in STATUS_PAGE_TYPES:
            for word in STATUS_WORDS:
                if _has_phrase(text, word):
                    add(slug, "status-word", f"'{word}' belongs on pricing or roadmap pages only")

        hero = page.get("hero")
        if ptype in ("home", "feature", "audience") or hero:
            hero = hero or {}
            headline = str(hero.get("headline") or "")
            if not headline.strip():
                add(slug, "hero-headline", "no hero headline")
            elif len(_words(headline)) > HEADLINE_MAX_WORDS:
                add(slug, "hero-headline", f"headline has {len(_words(headline))} words; keep it under 10")
            if not str(hero.get("subline") or "").strip():
                add(slug, "hero-subline", "no sub-line saying what it is")
            button = str(hero.get("button") or "").strip()
            if not button:
                add(slug, "hero-button", "no main button")
            elif button.lower() in VAGUE_BUTTONS:
                add(slug, "hero-button", f"button '{button}' is vague; make the action the product")

        if ptype == "home":
            sections = page.get("sections") or []
            if not (HOME_SECTIONS_MIN <= len(sections) <= HOME_SECTIONS_MAX):
                add(slug, "home-sections",
                    f"homepage has {len(sections)} sections; aim for {HOME_SECTIONS_MIN} to {HOME_SECTIONS_MAX}")
            concepts = page.get("first_screen_concepts") or []
            if len(concepts) > FIRST_SCREEN_CONCEPTS_MAX:
                add(slug, "first-screen-concepts",
                    f"{len(concepts)} concepts on the first screen; keep {FIRST_SCREEN_CONCEPTS_MAX} or fewer")
            if not str(page.get("creative_device") or "").strip():
                add(slug, "creative-device", "name the one creative device for the homepage")

        if ptype == "compare":
            if not slug.startswith("/vs/"):
                add(slug, "compare-slug", "comparison pages live at /vs/<rival>")
            if not TITLE_RE.match(str(page.get("title") or "")):
                add(slug, "compare-title",
                    "title must read '<Brand> vs <Rival> - Which <category> fits your <job>? | An in-depth comparison'")
            cells = page.get("cells") or []
            if not cells:
                add(slug, "compare-cells", "comparison page has no table cells")
            for i, cell in enumerate(cells, 1):
                row = cell.get("row") or f"row {i}"
                for side in ("us", "them"):
                    value = str(cell.get(side) or "").strip().lower()
                    if value not in CELL_VALUES:
                        add(slug, "cell-value", f"{row}: '{side}' must be Yes, Partly, No, Not stated or Coming")
                them = str(cell.get("them") or "").strip().lower()
                if them != "not stated":
                    if not str(cell.get("source") or "").startswith(("http://", "https://")):
                        add(slug, "cell-source", f"{row}: needs a source link from the rival's own page")
                    if not DATE_RE.match(str(cell.get("read") or "")):
                        add(slug, "cell-date", f"{row}: needs the date read as YYYY-MM-DD")
    return out


def main(argv: list[str]) -> int:
    args = [a for a in argv if not a.startswith("--")]
    as_json = "--json" in argv
    if len(args) != 1:
        print(__doc__.strip(), file=sys.stderr)
        return 2
    try:
        with open(args[0], encoding="utf-8") as fh:
            plan = json.load(fh)
    except (OSError, json.JSONDecodeError) as exc:
        print(f"cannot read plan: {exc}", file=sys.stderr)
        return 2
    if not isinstance(plan, dict):
        print("cannot read plan: the top level must be an object", file=sys.stderr)
        return 2
    findings = check_plan(plan)
    if as_json:
        print(json.dumps({"findings": findings, "count": len(findings)}, indent=2))
    else:
        for f in findings:
            print(f"{f['page']}: {f['rule']}: {f['message']}")
        print(f"{len(findings)} finding(s)")
    return 1 if findings else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
