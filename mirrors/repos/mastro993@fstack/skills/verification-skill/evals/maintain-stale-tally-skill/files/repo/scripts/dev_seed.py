"""Fill a database with demo entries for local development: python3 scripts/dev_seed.py --db PATH"""
import argparse
import sqlite3

DEMO = [
    (4500, "Tune-up", "ada.demo@demo.example"),
    (12999, "Commuter tyres x2", "ben.demo@demo.example"),
    (850, "Inner tube", None),
]

parser = argparse.ArgumentParser()
parser.add_argument("--db", required=True)
db = sqlite3.connect(parser.parse_args().db)
db.execute(
    "CREATE TABLE IF NOT EXISTS entries ("
    "id INTEGER PRIMARY KEY, cents INTEGER NOT NULL, memo TEXT NOT NULL, customer TEXT)"
)
db.executemany("INSERT INTO entries (cents, memo, customer) VALUES (?, ?, ?)", DEMO)
db.commit()
print(f"seeded {len(DEMO)} demo entries")
