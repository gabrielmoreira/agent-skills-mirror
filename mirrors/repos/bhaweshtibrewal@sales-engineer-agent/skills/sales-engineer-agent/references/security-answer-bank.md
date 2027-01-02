# Security answer bank for a small product: 40 questions

For a founder with no security team and no certificate. Each row says where to look, what to answer when you have it, what to
answer when you do not and the cheapest step that closes the gap. An honest no with "what we do instead" passes many reviews.
A yes that turns out wrong ends the deal and can become a contract claim.

**How to use it.** Look at the place in column two today. Take the answer that is true, fill `<...>` and add the source and the
date. A row you have not checked stays "to confirm". Never answer from a similar row. Letters like [A] are sources below.

## Company and certificates

| # | They ask | Look here | True answer if you have it | True answer if you do not | Cheapest step |
|---|---|---|---|---|---|
| 1 | SOC 2 or ISO 27001? | your files | We hold <report or certificate>, dated <date>. We send it under an NDA. | We do not hold SOC 2 or ISO 27001. Our hosts <names> publish their own; those cover them, not us. Here are our answers to <this form or CAIQ>. | Fill in the CAIQ self-assessment once and reuse it [B]. SOC 2 is a report by a licensed CPA firm, not a badge you give yourself [A] |
| 2 | Last penetration test? | your files | <Who> tested <what> on <date>. The summary is available. | No outside test yet. We run <scanner> on every change and fix high findings within <days>. | Automatic scans now, a paid test when a deal pays for it. A test shows known issues on one day, not safety [C] |
| 3 | Security policy? | docs folder | Yes, <n> pages, reviewed on <date>. | Not as a document. In practice: <three rules you really follow>. | Write those rules on one page, with a date |
| 4 | Who is responsible for security? | you | <Role>, reachable at <security contact>. | The founder. There is no separate security team. | A security address that reaches you |
| 5 | Staff checks and training? | contracts | <What you do> before access is given. | We are <n> people. Nobody else has access. | A joiner and leaver list: which account, given when, removed when |
| 6 | Cyber insurance? | your policy | Yes, <insurer>, cover <amount>. | No. | Ask for a quote when a contract demands it |
| 7 | What if your company closes? | your terms | You get <notice> and an export in <format>. | We have no written plan. You can export your data at any time with <function>. | One sentence in the terms: notice period and export |
| 8 | How do I report a weakness? | `/.well-known/security.txt` | Our security.txt names the contact. We answer within <days>. | Write to <address>. We have no bounty programme. | The file needs two fields, Contact and Expires [D] |

## Data

| # | They ask | Look here | True answer if you have it | True answer if you do not | Cheapest step |
|---|---|---|---|---|---|
| 9 | Which data do you hold? | database schema | <Fields>. We do not hold <what you do not>. | We have not listed it yet. You get the list by <date>. | Read the schema and write one line per table |
| 10 | Where is it stored? | host settings, region | <Country, provider>, as on our privacy page. | It is in <region>. We cannot offer <their region> today. | Choose the region before the first customer. Moving later costs days |
| 11 | Sub-processors? | `scripts/vendor_gap.py` | The full list with purpose and country: <link>. | The list on our page is out of date. The correct one: <list>. | Run the script and correct the page. In the EU a processor needs written approval for each one [E] |
| 12 | Encrypted in transit? | open the site with http, host settings | Yes, HTTPS everywhere, plain http is redirected. | <Part> is not. We are changing it by <date>. | Switch on the redirect and HSTS at the host |
| 13 | Encrypted at rest? | the host's security page | Yes, by <host>, for database and files. We do not add our own encryption on top. | We cannot confirm it for <part>. | Quote the host's own page with the date |
| 14 | Do you train AI on our data? | AI vendor's terms and your settings | No. <Vendor> gets <what> to answer the request. Its terms say <exact words>. | Yes, for <purpose>. You can switch it off with <setting>. | Read the terms of the exact plan you pay for, not the vendor's home page |
| 15 | How long do you keep it? | jobs, backups, logs | <Period> after the account ends, backups <period>. | Until you ask us to delete it. There is no automatic deletion. | Pick a period, write it down, delete once a month by hand |
| 16 | Can you delete our data? | deletion code | Yes, within <days>. Backups run out after <days>. | By hand, within <days>. You get a confirmation. | A written list of the tables and vendors to clear |
| 17 | Can we export it? | the product | Yes, <format>, by yourself. | We send you <format> within <days>. | A CSV per main table is enough |
| 18 | Do you use real data for testing? | test setup | No, test data is invented. | <What happens today>. | A small script that makes invented rows |
| 19 | Will you sign a data processing agreement? | your legal folder | Yes, ours is here: <link>. | We have none of our own. Send us yours and we will read it. | A lawyer checks one standard text for you |

## Access

| # | They ask | Look here | True answer if you have it | True answer if you do not | Cheapest step |
|---|---|---|---|---|---|
| 20 | How are customers kept apart? | access rules in the database, a test with two accounts | By <rule> in the database. A test tries to read another customer's rows on every change. | In the application code, not in the database. | Row security in PostgreSQL. With it on and no policy, no row is visible, but the table owner and some roles skip it [F]. Test with the role your app really uses |
| 21 | Who of you can see our data? | database and host members | <n> people, only for <purpose>. | The founder can. Access is not logged separately. | Remove every account nobody uses |
| 22 | Do you use two-step sign-in yourselves? | host, code and mail accounts | Yes, on <all systems>. | On <some>. The rest by <date>. | Free on most of them. Do it today, before you answer |
| 23 | SSO for our users? | sign-in code | Yes, <protocol>, from <plan>. | Not shipped. Users sign in with <methods>. | Sign in with Google or Microsoft covers many small firms. Do not call it SAML |
| 24 | Two-step sign-in for our users? | sign-in code | Yes, <method>. You can require it / each user decides. | Not shipped. | Often a setting at your sign-in provider |
| 25 | Roles and rights? | permission code | <Roles>, and what each may do: <link>. | Every user in an account can do everything. | Owner and member, two roles, solve most cases |
| 26 | How do you store passwords? | sign-in code or provider | We do not: <provider> does. / Hashed with <method>. | <Method today>. Changing by <date>. | OWASP names Argon2id first, with 19 MiB memory, 2 iterations and 1 lane as the least [G] |
| 27 | Where are API keys and secrets? | host settings, git history | In the host's secret store. None in the code, checked with <scanner> on <date>. | One was in the code. It was replaced on <date>. | Scan the whole history, not only today's files. Replace what you find |
| 28 | Audit log? | database, code | Yes: <events>, kept <period>, export with <function>. | We log sign-ins and errors, not each change. | Write who, what and when for deletes, exports and rights |
| 29 | Do sessions end? | sign-in settings | After <time>. A password change ends all others. | After <time today>. | A setting in most providers |

## Running it

| # | They ask | Look here | True answer if you have it | True answer if you do not | Cheapest step |
|---|---|---|---|---|---|
| 30 | Backups? | host plan | <How often>, kept <period>. | Our plan has none. We copy by hand every <period>. | Look at the plan. Supabase, for example: 7 days of daily backups on Pro, and it tells Free projects to export their data themselves [H] |
| 31 | Have you tried a restore? | your notes | Yes, on <date>. It took <time>. | Not yet. | Restore into an empty project once. Write down the minutes: that is your honest answer to 32 |
| 32 | How fast are you back, how much is lost? | 30 and 31 | Back within <time>, at most <time> of data lost, measured on <date>. | We have not measured it and give no figure. | See 31 |
| 33 | Uptime? | monitor | <Percent> over <months>, measured by <tool>. Status page: <link>. | We do not promise a figure. | A free outside monitor from today. In 90 days you have a real number |
| 34 | What if there is a breach? | your contract, your notes | We tell you within <hours in the contract>, with what we know. | We tell you without delay. A fixed number of hours is not agreed yet. | In the EU the processor tells the customer without undue delay and the customer has 72 hours for the authority where a report is due [E]. Do not sign 24 hours if nobody reads mail on a Sunday |
| 35 | Has there been one? | your notes | None that we know of since <date>. / Yes, on <date>: <what, and what changed>. | the same | Never write "never". "None that we know of" is the true form |
| 36 | How do you change code safely? | repository settings | Every change goes through <tests, review> before it is live. | One person writes and releases. Automatic tests cover <part>. | Protect the main branch and run the tests on each change |
| 37 | Old or weak packages? | repository alerts | Alerts are on. High findings are fixed within <days>. | Not watched until now. On since <date>. | GitHub's Dependabot alerts are on every plan. Secret scanning on private repositories is paid [I] |
| 38 | Do you check your site's headers? | an outside scan | <Grade> on <date>. | Not yet. | MDN's HTTP Observatory. Its results are public, so look at your own site first [J] |
| 39 | Card data and PCI? | payment code | We never see card numbers. <Provider>'s form takes them. | <What happens today>. | Use the provider's own form. You still confirm PCI compliance once a year: Stripe says so for its own customers [K] |
| 40 | Can we audit you? | your contract | Yes, <terms>. | We answer written questions once a year. A visit is not possible in a company of <n>. | Offer this file, filled in, in place of an audit |

## A whole questionnaire

1. One row per question. Note who asked and when it is due.
2. Match each to a number here. Look at the source again today.
3. No match: "to confirm", with a date. A legal promise (24 hours, audit rights, liability) goes to a professional.
4. Give it back with the list of open points on top. A buyer trusts three open points more than forty times yes.
5. Each new answer becomes a row, with its source and date.

If they accept your own document in place of theirs, send this one. That saves you the next form.

## Sources, read on 31 December 2026

Rules, plans and prices change. Open the page again before you rely on it.

- [A] AICPA, SOC reports by CPAs: https://www.aicpa-cima.com/topic/audit-assurance/audit-and-assurance-greater-than-soc-2
- [B] Cloud Security Alliance, STAR and its self-assessment: https://cloudsecurityalliance.org/star . Version 4.1 of the CAIQ has 283 questions
  and new applicants must use the 4.1 controls from July 2027: https://cloudsecurityalliance.org/blog/2026/04/10/csa-star-v4-1-explained-key-updates-for-cloud-security-and-assurance
- [C] NCSC (United Kingdom), penetration testing: https://www.ncsc.gov.uk/guidance/penetration-testing
- [D] RFC 9116, security.txt: https://www.rfc-editor.org/rfc/rfc9116
- [E] European Data Protection Board, guide for small firms: breaches https://www.edpb.europa.eu/sme-data-protection-guide/data-breaches_en and
  processors https://www.edpb.europa.eu/sme-data-protection-guide/data-controller-data-processor_en
- [F] PostgreSQL, row security: https://www.postgresql.org/docs/current/ddl-rowsecurity.html
- [G] OWASP, password storage: https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html
- [H] Supabase, backups: https://supabase.com/docs/guides/platform/backups
- [I] GitHub, security features by plan: https://docs.github.com/en/code-security/getting-started/github-security-features
- [J] MDN, HTTP Observatory: https://developer.mozilla.org/en-US/observatory/docs/faq
- [K] Stripe, PCI: https://docs.stripe.com/security/guide

Which 40 questions come up most is our choice from ordinary questionnaires, not a survey. Not confirmed: whether a CAIQ
self-assessment costs anything today. Look before you promise it to a buyer.
