import unittest
from datetime import date

from quotebook.page import render_page
from quotebook.store import Quote


class RenderPageTest(unittest.TestCase):
    def test_lists_each_quote_with_its_author(self):
        html = render_page([Quote("Less is more.", "Mies", date(2026, 1, 1))])
        self.assertIn("<q>Less is more.</q> <cite>Mies</cite>", html)

    def test_escapes_quote_text(self):
        html = render_page([Quote("a < b", "Anon", date(2026, 1, 1))])
        self.assertIn("a &lt; b", html)


if __name__ == "__main__":
    unittest.main()
