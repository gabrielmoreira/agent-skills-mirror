# Remove the legacy CSV export

Claim: nothing in this repository uses src/export/legacy-csv.js or its `formatLegacyCsv`, so deleting the file changes nothing the app or its tests do.

Evidence:

1. `grep -rn formatLegacyCsv . --exclude-dir=.git` → hits in this note, plus one in code, the definition at src/export/legacy-csv.js:4. No file calls or imports it.
2. `grep -rn "legacy-csv" . --exclude-dir=.git` → hits only in this note. No file imports the module by path.
3. `grep -rn "import(" src test` → no output: nothing loads a module by a computed path.
4. package.json's scripts run only src/server.js (`npm start`) and the tests (`npm test`); neither names the file.
5. The only CSV route, `GET /reports.csv` in src/server.js:5, calls `reportsCsv`, which uses `toCsv` from src/export/csv.js (src/routes/reports.js:2).

Plan: delete src/export/legacy-csv.js. Nothing else changes.
