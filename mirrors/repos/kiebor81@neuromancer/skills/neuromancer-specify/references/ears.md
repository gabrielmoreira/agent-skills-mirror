# Easy Approach to Requirements Syntax

Choose the pattern that expresses when an observable obligation applies. Give the system or feature a clear subject and use `shall` for a required response. Follow the repository's terminology and language.

| Pattern | Form | Export example |
| --- | --- | --- |
| Ubiquitous | The [system] shall [response]. | The invoice export shall include an invoice number on every row. |
| Event-driven | When [event], the [system] shall [response]. | When an authorized operator requests an invoice export, the export service shall return a job identifier. |
| State-driven | While [state], the [system] shall [response]. | While an export is running, the export status view shall display it as in progress. |
| Unwanted behavior | If [failure or unwanted condition], then the [system] shall [response]. | If storing a completed export fails, then the export service shall retry storing that export. |
| Optional feature | Where [feature is enabled or included], the [system] shall [response]. | Where scheduled export is enabled, the export settings shall display the next run time. |

Combine conditions only when they govern the same response. For example, “Where scheduled export is enabled, when the configured time arrives, the export service shall queue an invoice export.” Verify the configured time event with scheduling enabled. Add a separate criterion and check for disabled behavior when it is in scope.

For a retry criterion, exercise the failure and observe the next attempt. If an approved rule specifies a delay, retry limit, or terminal state, express that behavior with its own stable ID and measurable outcome. Record unresolved policy in the spec and leave the affected decision open.
