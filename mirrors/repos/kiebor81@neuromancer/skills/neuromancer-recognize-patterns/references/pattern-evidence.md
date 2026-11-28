# Evidence for recognizing patterns

Apply evidence at the scope where the behavior appears. A system can deploy as one unit, organize its modules by business capability, use ports and adapters for payment processing, and publish events for selected workflows.

| Decision area | Evidence to inspect |
| --- | --- |
| Deployment | Inspect actual build artifacts, release definitions, runtime configuration, and independent upgrade paths. For a modular monolith, establish both the single deployment and the internal module boundaries. For independently deployable services, check release coupling and ownership of APIs and data. |
| Module structure | Trace dependencies and public entry points. For layers, check which responsibilities each layer holds and which edges callers use. For feature-oriented modules, check which changes stay within a capability and where modules share code. For ports and adapters, trace how inbound calls reach the application and how outbound effects pass through contracts owned by the core or application. |
| Interaction | Trace producers, consumers, addressing, and delivery behavior. A queue may carry a command for one worker. Publish-subscribe delivers an event to registered consumers. Check which workflows actually depend on those interactions. |
| Data and domain modeling | Trace who accepts writes and which models serve reads. For CQRS, look for separately modeled command and query responsibilities. For domain-driven design, check how domain language and models apply within explicit bounded contexts. |
| Local design and programming | For an interchangeable strategy, trace selection and the implementation contract. For a functional core with an imperative shell, follow the pure computation and the surrounding I/O. For object-oriented design, trace how objects or collaborators encapsulate behavior and invariants. Scope each finding to the code that exhibits it. |

Authoritative definitions can help refine a candidate. Repository evidence establishes where it fits. [Architecture styles](https://learn.microsoft.com/en-us/azure/architecture/guide/architecture-styles/) · [Ports and adapters](https://alistair.cockburn.us/hexagonal-architecture) · [CQRS](https://cqrs.wordpress.com/wp-content/uploads/2010/11/cqrs_documents.pdf) · [Domain-Driven Design Reference](https://www.domainlanguage.com/wp-content/uploads/2016/05/DDD_Reference_2015-03.pdf) · [Functional Core, Imperative Shell](https://www.destroyallsoftware.com/screencasts/catalog/functional-core-imperative-shell)

## Example

An invoicing application releases as one unit. Its payment entry point calls the payment application through a port. The payment core also imports a concrete SQL adapter on one legacy path. An approved decision scopes ports and adapters to payments and prohibits that dependency.

Record the single deployment from the release configuration. Record partial ports-and-adapters conformance within payments, with paths for the compliant flow and the SQL import. Cite the scoped decision and the violated invariant. Report a payment-specific baseline and use the approved boundary for any new check. Classify the rest of invoicing from its own evidence and approved decisions.
