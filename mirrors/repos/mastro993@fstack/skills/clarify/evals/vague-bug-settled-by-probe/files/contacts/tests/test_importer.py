import os
import tempfile
import unittest

from contacts.importer import load_contacts


class LoadContactsTest(unittest.TestCase):
    def test_reads_email_and_name(self):
        with tempfile.NamedTemporaryFile("w", suffix=".csv", delete=False, encoding="utf-8") as f:
            f.write("email,name\nAda@Example.com , Ada Byron\n")
        try:
            self.assertEqual(load_contacts(f.name), [{"email": "ada@example.com", "name": "Ada Byron"}])
        finally:
            os.remove(f.name)


if __name__ == "__main__":
    unittest.main()
