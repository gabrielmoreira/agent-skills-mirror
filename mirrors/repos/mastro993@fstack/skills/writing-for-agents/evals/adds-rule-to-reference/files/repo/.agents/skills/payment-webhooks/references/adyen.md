# Adyen notifications

- Answer with the body `[accepted]`. Adyen treats any other body as a failure and retries.
- One request can carry several items in `notificationItems`. Handle each on its own, so one bad item does not block the rest.
- `success` is the string `"true"` or `"false"`, not a boolean.
- Amounts are in minor units, and the number of decimals depends on the currency: JPY has none.
