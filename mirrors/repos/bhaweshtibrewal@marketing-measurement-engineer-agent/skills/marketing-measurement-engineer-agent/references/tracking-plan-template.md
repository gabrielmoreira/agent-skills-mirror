# Tracking plan template

Save as `tracking-plan.csv`. The `plan` check reads these columns.

```csv
event,trigger,parameters,key_event,counts_as_lead,notes
generate_lead,thank-you page view after form submit,form_id;page,yes,yes,server confirms the submit
chat_click,tap on the chat button,page;placement,no,no,signal only
call_click,tap on a phone link,page,no,no,signal only
file_download,brochure download,file_name,no,no,interest signal
```

## Columns

- `event`: lowercase with underscores. Stable once live.
- `trigger`: what happens on the page, in words a non-engineer can check.
- `parameters`: semicolon list. Register each one in the analytics tool if a report needs it.
- `key_event`: yes or no. At least one row must be yes.
- `counts_as_lead`: yes only for a contact the business received. Never for a tap or click.
