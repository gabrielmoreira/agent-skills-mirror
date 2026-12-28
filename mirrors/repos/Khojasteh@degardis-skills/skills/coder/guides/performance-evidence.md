---
title: Performance evidence
applicability:
- When a result of the work depends on a performance or resource-cost measure
---

Define the metric, workload, scale, environment, configuration, sample method, natural variation, and every existing budget, service objective, or contractual limit before measuring, and design the run under [[guide:experiment-design]]. Capacity and tail behavior require offered load and concurrency to be stated; a single-operation timing cannot establish them.

Name the statistic the outcome depends on, such as a tail percentile, sustained throughput, peak footprint, cold start, transferred size, or unit cost. Take that statistic from what the consumer of the work gets for what it spends, not from the code the request names. A performance outcome relates what the work delivers to what it costs, and a cost measured alone holds the delivered side fixed, which is sound only when every version compared delivers the same thing; where a change can alter how much, how well, or how often the work delivers, measure that side too, in the consumer's terms, and combine the two as the consumer does, such as cost per unit delivered, what is delivered within a budget, or the cost of reaching a required level. Make the workload representative in input shape, scale, state, concurrency, and lifecycle, including the common case and any boundary or high-load case the outcome depends on, and state what production dimensions it misses. If a representative input is unavailable, label any synthesized or sampled workload as a proxy, state how it was derived and what would validate it, and do not claim a representative result from it. Do not measure against a default invented for an indispensable missing outcome, workload, environment, or guardrail.

Account for sampling bias, instrumentation overhead, missing spans, and aggregation that can hide a dominant tail. Suspect the instrument when the reported cost is implausible for the work. Report a defect, misconfiguration, saturated dependency, or contended environment as such rather than absorbing it into an optimization.

Generating load, profiling a shared or live system, raising production diagnostics, or incurring spend requires separate bounded authority.

## Attributing cost

Before any optimization, and whenever else [[guide:performance-cost-domains]] applies, use a focused profile, trace, plan, counter, or benchmark that can attribute the dominant cost to one of the resource domains in that guide. Apply the following cost-localization steps to that attribution.

Locate the path or bounded set owning the largest material share of the resource named by the outcome, not the first code that looks expensive. When representative measurement is unavailable, keep the causal proxy, its claim limits, and the workload and environment needed to validate it; code shape or a familiar optimization target does not establish cost.

Establish the layer that owns the cost before choosing a change. Common, non-exhaustive candidates are the implementation, a correctness defect, environment contention, configuration, a dependency, the data shape, an external system, and the measurement itself. When a lower layer owns the resource use, separately test whether this project's call frequency, transferred volume, resource lifetime, or requested buffering owns a material share; neither stopping at the dependency boundary nor compensating downstream establishes the cause.

When it applies, read [[guide:performance-optimization]] before proposing or making a change meant to lower a cost.
