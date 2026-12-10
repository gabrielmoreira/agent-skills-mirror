---
name: gas-code-throughput-queueing
description: Use for /gas-code-throughput-queueing. Use when sizing or tuning a system for throughput, and you need queueing basics such as Little's law, utilization versus latency, and scalability models to reason about limits.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Throughput and queueing

## Three laws to carry around

- **Little's law:** L = lambda x W. Items in the system equal arrival rate times time in system. 200 requests per second at 50 ms each means about 10 in flight. Use it to size pools and check measurements for consistency.
- **Utilization law:** U = X x S. Throughput times service time per item. A server at 80% busy has little room.
- **Latency explodes near saturation.** In an M/M/1 queue mean time in system is S / (1 - U). At 50% utilization that is 2S; at 90% it is 10S. Plan for headroom.

## Find the bottleneck resource

- For every resource (CPU, disk, network, DB connections, thread pool, a lock) measure utilization, saturation (queue length), and errors. This is Brendan Gregg's USE method.
- The resource that hits 100% first caps throughput. Speeding up anything else does nothing.

## Scalability models

- Amdahl's law covers serial fractions.
- Neil Gunther's Universal Scalability Law adds a coherency term: throughput can go down as you add nodes, because of crosstalk (locks, cache coherence, coordination). Fit it to measured throughput at several node counts to predict the peak.

## Pool and batch sizing

- Thread or connection pool size roughly equals throughput target times latency per item (Little's law), then adjust by measurement. Bigger is not better past the bottleneck; it just moves the queue.
- Batching raises throughput and raises latency per item. Pick the batch size from a sweep, not a guess.

## Load testing

- Ramp request rate in steps and record throughput and latency at each step. The knee where latency rises sharply is the practical capacity.
- Run long enough to see GC cycles, cache churn, and compactions.

## Pitfalls

- Reporting peak throughput measured with latency far over the target. Capacity is the rate at which latency still meets the SLO.
- Unbounded queues hide overload until memory runs out.
- Autoscaling on CPU when the bottleneck is a database connection pool.

## Checklist

- [ ] Little's law cross-check on measured numbers
- [ ] USE table for every resource, bottleneck named
- [ ] Capacity defined at the latency SLO, not at max throughput
- [ ] Pool and batch sizes chosen from a sweep

## Sources

- John D. C. Little, "A Proof for the Queuing Formula: L = lambda W", Operations Research 9(3), 1961.
- Brendan Gregg, the USE Method: https://www.brendangregg.com/usemethod.html
- Neil J. Gunther, *Guerrilla Capacity Planning*, Springer, 2007.
- Mor Harchol-Balter, *Performance Modeling and Design of Computer Systems: Queueing Theory in Action*, Cambridge University Press, 2013.
