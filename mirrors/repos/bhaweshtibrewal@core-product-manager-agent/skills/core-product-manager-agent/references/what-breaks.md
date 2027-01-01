# What breaks: 32 questions by type of feature

Pick the block that fits the feature. Take the three or four rows that can really happen and put the default answer into the
spec, word for word if you like. Each row has a test you can click yourself. Defaults are rules of thumb unless a source is named.
Sources were read on 31 December 2026.

## Export and import

| Question | Default answer for the spec | Test it in two minutes |
|---|---|---|
| A cell starts with `=`, `+`, `-` or `@`? | A tab in front, inside the quotes, in files people open in a spreadsheet. Not in files another program reads: it changes the data ([OWASP](https://community.owasp.org/attacks/CSV_Injection)) | A customer called `=1+1` |
| Are zeros in front and long numbers safe? | Our file holds them. Excel drops the zeros and turns digits after the 15th into 0 ([Microsoft](https://support.microsoft.com/en-us/office/keeping-leading-zeros-and-large-numbers-1bf7b935-36e1-4985-842f-5dfa51f85fe7)). Say so beside the button | A phone number that starts with `00` |
| Which rows does the export hold? | The rows of the filter on the screen. The button says how many | Filter to 3, export, count |
| What is the most rows? | One number and a message above it. An Excel sheet ends at 1,048,576 rows ([Microsoft](https://support.microsoft.com/en-us/office/excel-specifications-and-limits-1672b34d-7043-467e-8e27-269d656771c3)) | One row over the limit |
| An import has 3 bad rows in 200? | Import 197, give back a file with the 3 and the reason per row | Break three rows |
| The same file is imported twice? | Matched by one named field. The second time updates and does not double | Import twice |

`scripts/hard_rows.py` makes 20 such rows and compares what comes back out of the product.

## Invite and sign-in

| Question | Default answer for the spec | Test it in two minutes |
|---|---|---|
| The person opens the invite with another address? | Show both addresses and ask. Never join the wrong one in silence | Invite one address, sign in with another |
| Does a mail scanner use up the link? | The link opens a page with a button. The button does the work. Some mail providers open links to check them ([Supabase](https://supabase.com/docs/guides/auth/auth-email-templates)) | Open the link twice, then press |
| The invited person already has an account? | Join with it, no second account | Invite yourself |
| The invite is old, or was taken back? | 7 days, one use, a page that says who to ask | Take it back, then open it |
| What does "forgot password" say for an unknown address? | The same sentence as for a known one ([OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html)) | An address that never signed up |
| The last admin leaves? | Not possible until another admin is named | Remove yourself |

## Delete and cancel

| Question | Default answer for the spec | Test it in two minutes |
|---|---|---|
| Can it come back? | 30 days in a bin, then gone. The dialog says the date | Delete, restore |
| What hangs on it? | The dialog names it: "12 bookings go too" | Delete something with children |
| Do shared links and API keys still work after? | No, from the same minute | Open the shared link in a private window |
| An account with a running payment is deleted? | Cancel the payment first, in the same step. App Store: people must be told that billing goes on through Apple ([Apple](https://developer.apple.com/support/offering-account-deletion-in-your-app/)) | A test account on a paid plan |
| Can people delete the account inside a phone app? | Yes, the whole account. Switching it off is not enough for Apple (same page) | Find it from the settings |

What must be deleted and what must be kept by law: general information only, ask a professional.

## Payment

| Question | Default answer for the spec | Test it in two minutes |
|---|---|---|
| Pay is pressed twice? | One charge. The request carries a key. Stripe keeps a key for at least 24 hours ([Stripe](https://docs.stripe.com/api/idempotent_requests)) | Double click, look in the test dashboard |
| The payment notice comes twice, or in the wrong order? | Store the event id and skip a known one. Stripe says both happen ([Stripe](https://docs.stripe.com/webhooks)) | Send the same test event again |
| Our server was down when the notice came? | Stripe tries for up to three days in live mode (same page). A daily check compares paid with unlocked | Turn the endpoint off, pay, turn it on |
| They close the tab after paying? | Access comes from the notice, not from the thank-you page | Close the tab at once |
| The card fails at renewal? | Mail the same day, access for 7 more days, then read-only. Nothing is deleted | A test card that is declined |

## Messages and notifications

| Question | Default answer for the spec | Test it in two minutes |
|---|---|---|
| 40 things happen in an hour? | One mail that says 40 | Change 40 rows |
| Can they stop it from the mail? | Yes, without signing in. Over 5,000 a day to Gmail, marketing mail must have one-click unsubscribe ([Google](https://support.google.com/mail/answer/81126?hl=en)) | Press it in a private window |
| Who gets it when the person has left? | Nobody. Access is checked at sending, not at planning | Plan a mail, remove the person |
| 9 in the morning, where? | The time zone of the person who reads, stored by name (`Europe/Berlin`) and not as `+1` | Set another zone, look at the week the clock changes |

## Lists, search and permissions

| Question | Default answer for the spec | Test it in two minutes |
|---|---|---|
| Can I open a record of another customer by its number? | 404. Checked on the server for each record. Long random ids help and do not replace the check ([OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Insecure_Direct_Object_Reference_Prevention_Cheat_Sheet.html)) | Copy the address into a second account |
| What does an empty list say? | What would be here and the first step | A new account |
| Two people edit the same thing? | The second one sees "changed by Ana at 14:02" and picks | Two browsers |

## Files

| Question | Default answer for the spec | Test it in two minutes |
|---|---|---|
| Which files, how big? | A list of allowed endings and a size limit, checked on the server. We give the file a new name and keep it away from the website's own files ([OWASP](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html)) | Rename an `.html` file to `.png` |
| The upload stops half way? | Nothing is saved and the form keeps the text | Switch the network off |
| Who can open the file by its link? | The same people who can open the record | The link in a private window |
