# Worked example (invented)

An invented company sells a booking tool to small gyms. It runs social video and banner ads to three landing routes.
Leads arrive by form and by a chat button. Every number below is invented.

**Conversion.** A lead is a form received in the form backend or a chat message received in the chat inbox. Button
taps are secondary.

**Asset codes.** The Paid Media Manager Agent sends 12 cells. Codes run from `p1-a1-v1-ban` to `p3-a2-v1-vid`.

**Routing table to matrix.** Three routes times 12 cells gives 36 matrix rows. `utm_matrix.py build` writes 36 links
and flags one row with a capital letter in the source. Fixed and re-run: 0 problems.

**Landing page.** The page reads the asset code and click id, sends both on page view and on submit and prefills the
chat with "Ref p2-a1-v1-vid".

**One week of leads.** 58 forms and 31 chat messages received. 55 forms matched by click id. 27 chat messages matched
by reference. 4 chat messages had no reference and were counted as "unknown". 3 forms came from staff tests and were
excluded.

**Hand-off.** Asset codes on every lead row go to the Revenue Operations Analyst Agent for the lead-quality ledger.
The matched counts per cell go to the Paid Media Manager Agent.
