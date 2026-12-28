---
title: Jupyter notebooks
category: Runtime and platform
x-claim-provenance:
- claim: The notebook format is defined by a JSON schema; a code cell has an execution_count, which is an integer or null, and a list of outputs associated with executing that code.
  source: https://nbformat.readthedocs.io/en/latest/format_description.html
---

A notebook is a document and a live session at once, and the two can disagree. The file holds cells in document order; the kernel holds whatever state the cells left behind in the order they were actually run. A cell can depend on a variable defined by a cell below it, by a cell since edited or deleted, or by a run with different inputs, so a notebook whose outputs look right may not produce them when run from top to bottom. The execution counts stored with each cell show the order of the last runs, and gaps or decreasing numbers show that the saved outputs did not come from one clean pass.

The file is JSON that stores each code cell's source, its execution count, and its outputs. Outputs can hold tables of data, images, error traces with paths, and printed values, so a notebook committed with outputs can carry records, credentials, or internal locations that appear nowhere in its code. They also make diffs and merges noisy: a rerun changes counts and outputs without any change to the code, and a conflict falls inside JSON structure. Whether the project strips outputs, pairs notebooks with plain-text files, or keeps outputs as part of the record is its convention.

Code in a notebook resolves against the kernel's environment, which is not necessarily the project's: the kernel named in the metadata, the interpreter and packages it points to, the working directory it was started in, and magics and shell escapes that only an interactive kernel understands. Modules imported earlier in a session stay loaded, so an edit to an imported file has no effect until it is reloaded or the kernel restarts.

Evidence that a notebook works is a run of all cells in order in a fresh kernel, in the environment the project defines, to completion. A change to code inside a notebook is verified the same way, since tests and linters aimed at the project's modules do not reach it, and logic that other code depends on is importable and testable only once it lives in a module.
