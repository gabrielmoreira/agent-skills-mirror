# What a finished product has

The `100x-cook` skill turns one sentence into a product, and this list is how it knows what "finished" means. A prototype works when you show it. A product works when a stranger uses it and nobody is there to help.

Go through it once in Stage 0, while you write the prompt. Every line that fits becomes an ask in `.100x/project.md`, with how to check it. A line that does not fit gets one line under Assumptions with the reason ("no accounts: everything stays on this device"). Skip none silently. Then stop: what is not on this list and not in the brief is a next ask, not a feature.

## The job

- The one thing it is for works from start to end with real input, not sample data.
- What people make is still there after a reload, a restart and an update. They can change it, delete it and get it out.
- The second visit is as good as the first: what they were doing is easy to find.

## A stranger's first minute

- It says what it is and what to do first, with no tour.
- Every empty screen has the next step on it.
- No dead ends: every button does something, every link goes somewhere, no "coming soon".

## When things go wrong

- Wrong input gets a sentence that says how to fix it, and keeps what was typed.
- No network, a slow answer, a failed save: people see it, and nothing they made is lost.
- Doing something twice, going back, two tabs open: no doubles and no broken state.

## People and their data

- Accounts only when the job needs them. Then all of it: sign up, sign in, sign out, a forgotten password, deleting the account.
- Nobody can read or change what belongs to someone else. Test it with two accounts, by address and by request, not by looking at the screen.
- No key or password in the code or in what a browser downloads. It says what it keeps, in one short page when it keeps anything about people.

## Where it runs

- The phones and screens the brief means, or a phone and a laptop when it names none.
- With a keyboard only, with text made larger, and with colours a person can read.
- Quick enough that nobody wonders whether it is working.

## Ready to hand over

- From a fresh copy, the README gets it running with the commands it gives. Try them in an empty folder.
- The real build passes, and what you test is that build and not the development server.
- Every setting it needs is listed with an example. What only the owner can do (a paid key, a domain, a store account) is a short list with the steps.
- Tests cover the one job from start to end, so the owner can change it later without fear.

## Paid services and keys

Never sign up, buy or use a key that is not this project's own. Build the real connection, run it in the service's test mode when the project has a test key, and otherwise against a stand-in that says it is one. The final message puts it first: "Payments need your Stripe key, three steps in the README". A product that waits for a key is ready except for that, and is never called live.

## Other kinds of product

- A game: start, play, lose or win, and start again, with settings and progress saved. Sound can be turned off.
- A command line tool or a library: install, help, errors with a way out, exit codes, and the first example in the README works as written.
- A website: every page has real words, forms arrive somewhere, and shared links show a title and a picture.
