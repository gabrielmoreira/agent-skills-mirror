---
title: PyTorch
category: Framework and library
x-claim-provenance:
- claim: Completely reproducible results are not guaranteed across PyTorch releases, individual commits, or different platforms, and results may not be reproducible between CPU and GPU executions, even when using identical seeds.
  source: https://docs.pytorch.org/docs/stable/notes/randomness.html
- claim: torch.load uses an unpickler under the hood and data from an untrusted source is never to be loaded; weights_only indicates whether the unpickler is restricted to loading only tensors, primitive types, dictionaries, and types added as safe globals, and its default is False in the documentation of one release and True in that of a later one.
  source: https://docs.pytorch.org/docs/stable/generated/torch.load.html
- claim: No-grad mode excludes operations from being recorded in the backward graph; evaluation mode is not a mechanism to disable gradient computation and is orthogonal to no-grad and inference mode, changing the behavior of modules such as Dropout and BatchNorm2d.
  source: https://docs.pytorch.org/docs/stable/notes/autograd.html
- claim: Tensors that require gradients have gradients accumulated into their .grad attribute, and in-place operations can overwrite values required to compute gradients.
  source: https://docs.pytorch.org/docs/stable/notes/autograd.html
- claim: Deterministic algorithms can be required in place of nondeterministic ones, are often slower, and throw an error for an operation known to be nondeterministic without a deterministic alternative; data-loader workers are reseeded separately.
  source: https://docs.pytorch.org/docs/stable/notes/randomness.html
- claim: By default GPU operations are asynchronous, so time measurements without synchronization are not accurate.
  source: https://docs.pytorch.org/docs/stable/notes/cuda.html
- claim: Saving a module's state dict rather than the module itself is recommended for compatibility.
  source: https://docs.pytorch.org/docs/stable/notes/serialization.html
---

A module carries a mode, and the mode changes what it computes. In training mode dropout zeroes activations at random and batch normalization uses the current batch's statistics and updates its running averages; in evaluation mode dropout does nothing and batch normalization uses the stored averages. `model.eval()` and `model.train()` switch that mode and have nothing to do with gradients, while `torch.no_grad()` and inference mode stop operations being recorded for differentiation and have nothing to do with the mode. Evaluating in training mode gives noisy results and alters the running statistics, and running a forward pass without disabling recording keeps the graph and its memory alive.

Gradients accumulate. `backward()` adds into each parameter's `.grad`, so a loop that does not clear gradients between steps trains on a running sum. Some operations modify tensors in place, and an in-place change to a tensor that the recorded graph still needs raises at backward time or, where no check catches it, changes the result.

Reproducibility has limits the code cannot remove. Fixing seeds does not guarantee identical results across PyTorch releases, platforms, or between CPU and GPU, and some operations are nondeterministic unless deterministic algorithms are requested, at a cost in speed or with an error where none exists. Data-loader workers have their own random state. A numeric difference after a change is therefore evidence of a behavioral change only against the run-to-run variation of the unchanged code in the same environment.

Devices and types are part of every tensor. Operands on different devices raise, mixed precision and default float types change numeric results, and moving a tensor to another device or type creates a new tensor. What a GPU run reports for time and memory depends on asynchronous execution: timing without synchronizing measures when work was queued, not when it finished.

A saved checkpoint is a serialized object. `torch.load` unpickles, so a file from an untrusted source is code to run; `weights_only` restricts what can be loaded, its default differs between PyTorch versions, and its value is an explicit decision for each loading site. A state dictionary is tied to the module's parameter names, so renaming or restructuring a module breaks loading of existing checkpoints, and optimizer and scheduler state, the mode, and preprocessing are not part of it unless saved alongside.

Evidence about a training or model change comes from the resolved PyTorch build and its accelerator libraries, on the device type the project runs, with shapes, batch sizes, and data representative of the real ones, including the last short batch and a batch of one.
