from html import escape

from quotebook.store import list_quotes


def render_page(quotes=None):
    quotes = list_quotes() if quotes is None else list_quotes(quotes)
    items = "\n".join(
        f"<li><q>{escape(q.text)}</q> <cite>{escape(q.author)}</cite></li>" for q in quotes
    )
    return f"<!doctype html>\n<title>Quotebook</title>\n<ul>\n{items}\n</ul>\n"
