import csv


def export_totals(totals, path):
    with open(path, "w", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(["office", "day", "total"])
        for row in totals:
            writer.writerow(row)
