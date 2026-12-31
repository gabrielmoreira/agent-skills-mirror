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

## 3. On the landing page

- A small script reads the asset code and the click id from the URL and keeps them for the visit.
- It sends both on page view and again on the contact action (form submit, chat button, call button).
- A chat button prefills the message with a short reference built from the asset code, for example "Ref p2-a1-v2-vid".
  Never put personal data in the prefill.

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
