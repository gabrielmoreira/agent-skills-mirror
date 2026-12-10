---
name: gas-code-sparse-linear-algebra
description: Use for /gas-code-sparse-linear-algebra. Use when solving large linear systems, eigenproblems, or least squares with mostly zero matrices, and you need sparse formats, direct versus iterative solvers, preconditioning, and convergence checks.
category: development
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Sparse linear algebra

## Formats

| Format | Good for |
|---|---|
| COO (triplets) | Building the matrix |
| CSR | Row slicing, matrix-vector products, most solvers |
| CSC | Column slicing, many direct solvers |
| Block formats (BSR) | Matrices with dense small blocks (finite elements with several unknowns per node) |

Build in COO, convert once to CSR or CSC. Never insert entries one by one into CSR in a loop.

## Direct or iterative

- **Direct** (sparse LU, Cholesky, QR): robust, predictable, memory grows with fill-in. Good up to millions of unknowns in 2D problems. Libraries: SuiteSparse (CHOLMOD, UMFPACK, SPQR), MUMPS, PARDISO, SuperLU (behind `scipy.sparse.linalg.spsolve`).
- **Iterative** (Krylov methods): memory-light, scale to huge problems, but need a good preconditioner.
  - Symmetric positive definite: Conjugate Gradient (CG).
  - Symmetric indefinite: MINRES.
  - General nonsymmetric: GMRES (with restarts), BiCGSTAB.
  - Least squares: LSQR, LSMR.
- Eigenvalues of large sparse matrices: Lanczos or Arnoldi (ARPACK via `scipy.sparse.linalg.eigsh` and `eigs`), LOBPCG.

## Preconditioning

The preconditioner decides whether an iterative solver converges in 20 iterations or 20,000.

- Simple: Jacobi (diagonal), incomplete LU or Cholesky (ILU, IC).
- Strong for elliptic PDEs: algebraic multigrid (AMG: hypre BoomerAMG, PyAMG, ML or MueLu in Trilinos).
- Domain decomposition for parallel runs (PETSc offers many).

## Fill-in and ordering

Reordering rows and columns (AMD, nested dissection via METIS) reduces fill-in for direct solvers dramatically. Most libraries do it automatically; check that it is on.

## Convergence checks

- Monitor relative residual `||b - Ax|| / ||b||`. Set tolerances from the accuracy you need, not 1e-15 by habit.
- A small residual does not guarantee a small error for ill-conditioned systems (`gas-code-numerical-stability`).
- Log iteration counts. A jump after a code change is a regression signal.

## Scale up

PETSc and Trilinos provide distributed sparse matrices, solvers, and preconditioners on MPI (`gas-code-hpc-mpi`).

## Checklist

- [ ] Matrix built in COO and converted once
- [ ] Direct versus iterative decided by size and structure
- [ ] Solver matched to symmetry and definiteness
- [ ] Preconditioner chosen and iteration counts logged
- [ ] Residual tolerance justified

## Sources

- Yousef Saad, *Iterative Methods for Sparse Linear Systems*, 2nd ed., SIAM, 2003: https://www-users.cse.umn.edu/~saad/IterMethBook_2ndEd.pdf
- Timothy A. Davis, *Direct Methods for Sparse Linear Systems*, SIAM, 2006.
- Golub and Van Loan, *Matrix Computations*, 4th ed., Johns Hopkins University Press, 2013.
- SciPy sparse linear algebra: https://docs.scipy.org/doc/scipy/reference/sparse.linalg.html
- PETSc: https://petsc.org/
