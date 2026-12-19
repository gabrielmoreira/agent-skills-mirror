"""Gunicorn entrypoint (SKILL.md §4.1): app = create_app()."""

from ref_api.app import create_app

app = create_app()
