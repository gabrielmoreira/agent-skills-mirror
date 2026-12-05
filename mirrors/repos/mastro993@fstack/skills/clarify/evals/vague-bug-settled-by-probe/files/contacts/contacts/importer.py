import csv
import sys


def load_contacts(path):
    contacts = []
    with open(path, encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            contacts.append({"email": row["email"].strip().lower(), "name": row["name"].strip()})
    return contacts


def main(argv):
    contacts = load_contacts(argv[1])
    print(f"imported {len(contacts)} contacts")


if __name__ == "__main__":
    main(sys.argv)
