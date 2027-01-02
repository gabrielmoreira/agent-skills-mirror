# The first hour: an app on Supabase, or on a Postgres the browser talks to

One person, no security team. In this order. Every step reads only.

## 1. What can a customer do? (5 minutes)

Paste `scripts/customer_powers.sql` into the SQL editor and run it. It is one SELECT on the rules of the database. It never reads rows.

| Line | In plain words | Repair |
|---|---|---|
| SETS OWN VALUE | The customer may change his own row, and `plan`, `credits` or `role` stand in the same row. He opens the browser console and is on the paid plan | Take the right to change away and give it back for the harmless columns only. The repair column has the line ready |
| JOINS ANY TEAM | He adds himself to a team by its number. The rule asks who he is and not whether he belongs there | Invitations: only the server adds members. Or the check looks the team up in a table he cannot write |
| NO ROW SECURITY | Everybody with the public key reads the table. The public key is in your page | Switch row security on, then a rule for each thing a user may do |
| RULE FOR EVERYBODY | "Signed in" is not "his". Every customer passes | Compare the owner column with `auth.uid()` |
| BELIEVES THE USER | The rule reads a field that the user fills in himself | A table that only the server writes |
| FUNCTION PAST THE RULES | The function runs with the owner's rights and the browser can call it | Take the right to call it away, or let it ask who is calling and whether he may |
| VIEW PAST THE RULES | The view shows all rows although the table is locked | `security_invoker = true` |
| CAN ALSO CHANGE | All other columns a customer can write | Read the list. No script knows that `level` means the discount |

Supabase has its own check, the Security Advisor. Run it too: it covers tables without row security, open views, functions and more. On its page
(https://supabase.com/docs/guides/database/database-advisors) there is no check for single columns, so SETS OWN VALUE and JOINS ANY TEAM do
not show up there. That row rules do not stop a column is by design: rules choose rows, column rights choose columns
(https://supabase.com/docs/guides/database/postgres/column-level-security). Both read 31 Dec 2026, the last part of the first page was
not read.

**Who may change the plan after the repair?** Your server with its service key, for example after the payment webhook. Look for the places in the code
where the browser changed it until now, because they stop working. Try the repair on a copy first.

## 2. Prove one of them (5 minutes)

On a copy or with your own test account, in the browser console of the app while signed in. Change your own row only:

```js
await supabase.from("profiles").update({ plan: "paid" }).eq("id", (await supabase.auth.getUser()).data.user.id).select()
```

A row back with `paid`: it was open. After the repair: `permission denied`. Set the value back.

## 3. The second key (5 minutes)

```bash
grep -rnE "service_role|SERVICE_ROLE|sb_secret_" --include='*.js' --include='*.ts' --include='*.tsx' --include='*.html' . -l | grep -v node_modules
```

Names of files only. None of them may reach the browser. In the build folder the search has to come back empty. The secret key passes every rule
above. Was it ever in the page: change it today.

## 4. The headers (3 minutes)

`curl -sIL https://your-app.example > headers.txt`, then `python3 scripts/checklist.py headers headers.txt`.

## 5. The four doors the database does not see (30 minutes)

- **Payment webhook:** is the signature checked before anything is written? Same event twice, one effect?
- **Reset and invitation links:** once, one hour, for this address only.
- **Paid calls (AI, SMS):** does the server check the credit before the call? A limit for each user?
- **Uploads:** size, type by content, a new name, a bucket that is not open.

Then the ten checks: `python3 scripts/checklist.py list`.
