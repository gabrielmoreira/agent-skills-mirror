# Product requirements apply across business functions

Treat every reported product requirement as applying to catalog teams and teams built from scratch. The organization, VM, team, or work product in a report is an example for diagnosis and verification. Infer no catalog-specific requirement from it.

Implement shared behavior using declared capabilities, work-product state, permissions, or team configuration. A custom function with the same declarations must get the same behavior. Never select shared behavior or its defaults by catalog key, team name, or media type merely because the motivating example used it.

When verifying a shared change, include a different business function or a custom team alongside the motivating example.

Never create a business-function-specific database table. Represent the structured data a function needs through shared models and function-scoped declarations. Use declared work-product types and fields, evidence definitions, measures, facts, and KPIs as appropriate. Extend the shared model when a new data shape requires it.
