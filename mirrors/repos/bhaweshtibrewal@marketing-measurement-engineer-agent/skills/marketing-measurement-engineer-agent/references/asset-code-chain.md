# The asset-code chain

Goal: every received lead can be traced to the exact ad asset that brought it.

## 1. The code

- One short asset code per creative cell, for example `p2-a1-v2-vid` (problem 2, angle 1, version 2, video).
- Lowercase, no spaces, no personal data, no product or customer names.
- The Paid Media Manager Agent owns the cell list. This skill owns the codes.

## 2. On the ad link

- The ad URL carries the asset code as its own parameter and the ad platform's click id (most platforms add it
  automatically: check the platform's current setting).
- The content tag (`utm_content`) carries the same asset code, so analytics and the ad platform agree.

## 3. On the page: `assets/where-from.js`

Copy the file next to the site's other scripts and add one line before `</body>` on every page: a script tag with these
attributes. The whole line stands at the top of `where-from.js`, ready to copy.

```text
src="/where-from.js" data-consent="wait" defer
```

| Then | Without any more work |
|---|---|
| A form on your own site | has hidden fields `wf_code`, `wf_source`, `wf_medium`, `wf_campaign`, `wf_content`, `wf_click_type`, `wf_click_id`, `wf_from_site`, `wf_landing` |
| A WhatsApp or mail link | ends its ready text with `Ref: <code>` |
| Your own code | can ask `whereFrom.data()` and `whereFrom.ref()` |

- `wf_landing` is the first folder of the page, such as `/blog`. The rest of an address can hold a name or a secret code, so it is left out.
- **A form service** (the form's `action` is another site): add `data-where-from` to the `<form>`. Without it nothing goes there. A form in
  a frame of another site cannot be filled: use the code in the link to it, or your own form.
- **A form that your code sends with fetch:** put `...whereFrom.data()` into the body and save the fields in the table of the orders.
- **Several pages before the form:** the script can only remember with a yes. Call `whereFrom.allow()` where the banner gets its yes and
  `whereFrom.forget()` where it is taken back. Whether you need the yes for this is a legal question. Without it, link ads to the page
  that has the form.
- **Test it:** open `assets/test-page.html` from the folder in a browser, click the first link: 8 of 8 ok. Then open your own page with
  `?utm_source=test&utm_campaign=test&utm_content=test-1` and send yourself the form and a chat.

**If you use GA4** (not needed for the above). On the thank-you page, or where your code gets the "saved" from the server:

```js
gtag("event", "generate_lead", { asset_code: whereFrom.ref() });
```

`generate_lead` is a name Google recommends for a sent form (https://support.google.com/analytics/answer/9267735). `asset_code` is
invisible in reports until you add it: Admin, Custom definitions, new custom dimension, scope Event, parameter `asset_code`. A standard
property has 50 of them and the first data shows after 24 to 48 hours (https://support.google.com/analytics/answer/14240153, both read 31
Dec 2026). Mark `generate_lead` as a key event, never the tap on the chat button.

## 4. The real conversion

- The conversion is the message or form the business received, not the tap on the button.
- Match the received message to the visit by its reference, or the form to the visit by the stored click id.
- Send the matched, confirmed lead back to the ad platform as an offline conversion where the platform supports it.

## 5. The matrix from the routing table

- Keep one routing table: route, angle or offer, live or not.
- Derive matrix rows from it (route times asset), with the asset code in the `content` column.
- Run `scripts/utm_matrix.py build matrix.csv`. A new route or angle gets its links on the next run without anyone
  adding them by hand.

## Checks

- Page view and contact action carry the same code.
- Content tag and asset code match.
- No link was tagged by hand.
- A message without a reference is counted with source "unknown", never guessed.
