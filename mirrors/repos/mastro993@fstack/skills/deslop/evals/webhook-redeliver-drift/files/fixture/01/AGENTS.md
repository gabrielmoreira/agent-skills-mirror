# Relay

- Every route handler wraps its body in try/catch and returns `errorResponse(err)`. `errorResponse` logs the failure, so handlers never log errors themselves.
- Tests: `npm test`.
