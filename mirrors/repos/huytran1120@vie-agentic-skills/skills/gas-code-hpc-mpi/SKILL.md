---
name: gas-code-hpc-mpi
description: Use for /gas-code-hpc-mpi. Use when a scientific or simulation code must scale across many cores or nodes, and you need MPI domain decomposition, collectives, hybrid MPI plus OpenMP, scaling studies, and HPC job hygiene.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# HPC with MPI

## Is MPI the right tool?

- One node with many cores: threads (OpenMP, TBB, rayon) are simpler (`gas-code-parallelism`).
- Many nodes, tightly coupled computation (stencils, PDE solvers, particle codes, dense linear algebra): MPI.
- Embarrassingly parallel tasks: a job array or task framework (Slurm arrays, Dask, Ray) is easier.

## Core patterns

- **Domain decomposition.** Split the grid or mesh across ranks. Each rank owns a subdomain plus ghost (halo) cells copied from neighbors each step.
- **Halo exchange** with nonblocking point-to-point (`MPI_Isend`, `MPI_Irecv`, `MPI_Waitall`). Overlap communication with interior computation.
- **Collectives** for global operations: `MPI_Allreduce` (global sums, norms, convergence checks), `MPI_Bcast`, `MPI_Gather`. Collectives are optimized by the MPI library; do not reimplement them with loops of sends.
- **Cartesian topologies** (`MPI_Cart_create`) to find neighbors cleanly.
- **Parallel I/O** with MPI-IO or HDF5 parallel, not one file per rank at large scale.

## Hybrid

MPI between nodes plus OpenMP or GPU offload within a node reduces memory duplication and message counts. Pin ranks and threads to cores and NUMA domains (`--bind-to`, `OMP_PROC_BIND`, `OMP_PLACES`).

## Scaling studies

- **Strong scaling:** fixed total problem, more ranks. Report speedup and parallel efficiency.
- **Weak scaling:** fixed problem per rank. Ideal is constant time.
- Profile communication with tools such as Score-P, TAU, HPCToolkit, or the mpiP lightweight profiler. Look for load imbalance and time in waits.

## Python

mpi4py with numpy buffers (uppercase methods like `Send`, `Recv`, `Allreduce`) avoids pickling. Lowercase methods pickle arbitrary objects and are slow for big data.

## Job hygiene

- Test on 1, 2, and 4 ranks locally before using hundreds.
- Checkpoint and restart for long runs.
- Record modules, compiler, MPI library version, and job script with results (`gas-code-reproducible-research`).

## Pitfalls

- Deadlocks from blocking sends in both directions. Use nonblocking calls or `MPI_Sendrecv`.
- `Allreduce` every iteration when only every 10th needs it.
- Floating-point reductions giving different results with different rank counts (`gas-code-numerical-stability`).

## Checklist

- [ ] MPI justified over threads or task frameworks
- [ ] Decomposition and halo exchange with nonblocking calls
- [ ] Collectives used for global operations
- [ ] Strong and weak scaling measured, imbalance checked
- [ ] Environment and job script recorded

## Sources

- MPI Forum standard documents: https://www.mpi-forum.org/docs/
- Gropp, Lusk, Skjellum, *Using MPI*, 3rd ed., MIT Press, 2014.
- mpi4py: https://mpi4py.readthedocs.io/
- OpenMP specifications: https://www.openmp.org/specifications/
- Victor Eijkhout, *Introduction to High Performance Scientific Computing*: https://theartofhpc.com/
