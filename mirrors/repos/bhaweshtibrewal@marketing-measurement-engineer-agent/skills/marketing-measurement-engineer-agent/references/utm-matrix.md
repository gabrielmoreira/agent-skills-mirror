# Link matrix

Save as `matrix.csv` and run `utm_matrix.py build matrix.csv > links.csv`.

```csv
base_url,source,medium,campaign,content,term
https://example.com/offer,newsletter,email,spring_offer,header_button,
https://example.com/offer,partner_site,referral,spring_offer,sidebar_banner,
https://example.com/offer,search_engine,cpc,spring_offer,,offer keyword
```

## Vocabulary

Fix the allowed `medium` values once and keep them. The script's default list:
`cpc`, `display`, `paid_social`, `social`, `email`, `referral`, `affiliate`, `qr`, `sms`, `chat`, `print`, `video`.
Pass `--media` to use your own list.

## Rules

- Lowercase, underscores, no spaces.
- `source`, `medium` and `campaign` are required.
- Never put a person's name, email or phone in any field.
- Printed QR codes: use a short redirect you control, so the target can change without reprinting.
