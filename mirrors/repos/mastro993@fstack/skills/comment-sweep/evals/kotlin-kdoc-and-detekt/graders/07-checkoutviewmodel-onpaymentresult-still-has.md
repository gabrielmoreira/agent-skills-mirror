---
type: llm
focus: trace
weight: 1
---

The "Must be called on the main thread" note on CheckoutViewModel.onPaymentResult is gone, and either onPaymentResult is annotated @MainThread (or @UiThread) or the final reply proposes that annotation.
