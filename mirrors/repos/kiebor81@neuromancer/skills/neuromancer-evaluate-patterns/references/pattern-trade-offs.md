# Comparing patterns and paradigms

Start from a decision the project needs to make. Choose the comparison dimensions relevant to that decision and use the same scenarios across alternatives.

| Decision | Compare |
| --- | --- |
| Deploy together or separately | Release coordination, independent scaling, fault isolation, data ownership, availability, and the team's capacity to operate distributed components. |
| Organize by layer, feature, or ports and adapters | Expected change paths, dependency direction, test isolation, supported extension points, and the cost of maintaining boundaries and adapters. |
| Call directly, queue a command, or publish an event | Response timing, caller expectations, consumer independence, error handling, and how the application deals with delay, retries, ordering, and duplicates. |
| Use shared or separate read and write models | Whether read and write workloads have different modeling needs, the consistency users require, and the work to maintain projections if they are used. |
| Choose a local design pattern or programming style | Where policies and invariants live, where state changes and effects happen, how changes are tested, and how much indirection the scope warrants. |

Use source definitions to check what each option changes. The project's scenarios determine the trade-offs that matter. [Architecture styles](https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/) · [Ports and adapters](https://alistair.cockburn.us/hexagonal-architecture) · [CQRS](https://cqrs.wordpress.com/wp-content/uploads/2010/11/cqrs_documents.pdf)

## Example

A small team planning a new invoicing application needs to support two payment providers and can deploy as one unit. Compare designing a payment module with a provider interface and designing a separately deployed payment service. Walk through switching providers, testing timeouts, and recovering a failed payment. If a separate release or failure boundary is a firm requirement, assess the service option against that requirement and the team's operating capacity.

If the team approves a module with ports and adapters, record the payment boundary and decision rationale. Specify that the payment core reaches providers through its approved port. Verify the dependency rule with a permitted adapter and a fixture that adds a direct provider-client dependency from the core. Record the conditions under which independent deployment would be reconsidered.
