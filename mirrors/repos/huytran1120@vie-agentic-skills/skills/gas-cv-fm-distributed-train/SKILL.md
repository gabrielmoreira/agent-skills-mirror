---
name: gas-cv-fm-distributed-train
description: Use for /gas-cv-fm-distributed-train. Use when launching multi-GPU or multi-node vision pretraining with PyTorch DDP, FSDP2, or DeepSpeed, including mixed precision, checkpoints, Slurm, and failure recovery.
category: ai-ml
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Distributed training

Prove the step on one GPU. Then shard. A distributed bug looks like a quiet hang or a loss that is not the single-GPU loss.

Docs: https://docs.pytorch.org/docs/main/distributed.fsdp.fully_shard.html and https://docs.pytorch.org/tutorials/recipes/distributed_checkpoint_recipe.html

## Launch

```bash
torchrun --standalone --nproc_per_node=8 -m src.pretrain.train --data-version 2026-04-02
```

One process per GPU. `LOCAL_RANK` is the device. Set the CUDA device from that rank before you build the model.

## Which parallel

| Situation | Use |
|---|---|
| Model and activations fit on one GPU | DDP (`DistributedDataParallel`) |
| Parameters do not fit | FSDP2 `fully_shard`, bottom-up: each transformer block, then the root |
| The cluster is already a DeepSpeed shop | DeepSpeed ZeRO, their config for the installed version |

Do not wrap the same module in DDP and FSDP. FSDP2's `fully_shard` does not wrap the class. It registers hooks. Call `model(input)`, not a bare `forward`, or the all-gather hooks do not run. Apply `fully_shard` to blocks before the root so each block is its own communication group.

Initialize the optimizer after `fully_shard`, on the sharded parameters.

## Precision

bfloat16 on GPUs that support it:

```python
with torch.amp.autocast("cuda", dtype=torch.bfloat16):
    loss = model(batch)
```

bfloat16 does not need a `GradScaler`. fp16 does (`torch.amp.GradScaler("cuda")`). If you see NaNs, turn autocast off and confirm the single-GPU fp32 loss first.

## Checkpoints

Use distributed checkpoint so a save from N ranks can load on M ranks. The PyTorch recipe wraps model and optimizer in a `Stateful` object whose `state_dict` calls `get_state_dict`, then `dcp.save({"app": state}, checkpoint_id=path)`. Load with `dcp.load` and `set_state_dict`.

Also store, beside that directory: step, epoch, data version, git commit, scaler state if fp16, and RNG if you need bit-exact resume. A weights-only file does not resume the optimizer.

Catch SIGTERM (preemption) and run that save. The next job starts from the last complete `checkpoint_id`, not from a half-written directory. Write the checkpoint to a temp name and rename when `dcp.save` returns.

## Cluster

Slurm, one node group, 8 GPUs, adjust to the partition the user named:

```bash
#SBATCH --nodes=2
#SBATCH --ntasks-per-node=1
#SBATCH --gpus-per-node=8
srun torchrun --nnodes=$SLURM_NNODES --nproc_per_node=8 \
  --rdzv_backend=c10d --rdzv_endpoint=$MASTER_ADDR:$MASTER_PORT \
  -m src.pretrain.train --data-version "$DATA_VERSION"
```

`MASTER_ADDR` is the first hostname from `scontrol show hostnames "$SLURM_JOB_NODELIST"`, not localhost, once `--nodes` is more than 1.

Kubernetes: use the cluster's existing PyTorchJob or indexed job. Do not invent a new operator. The container command is still `torchrun`.

## When it is slow or dead

This is the multi-node debug. Do not add a second skill.

Log images/sec, GPU util, and data-wait time separately. Set `NCCL_DEBUG=INFO` only for the failing job, and turn it off after. A hang that is one rank waiting on a collective is a deadlock or a missed barrier, not a reason to raise the timeout until the job "finishes".

- High data wait: loader, shard storage, or too few workers. Not FSDP.
- Hang at step 0: rank mismatch, a shard missing on one node, or NCCL and a firewall. Compare `world_size` to `nodes * gpus`.
- Loss differs from the single-GPU run: batch was scaled and learning rate was not, or a rank saw a different data version.

DeepSpeed configs go stale. Validate the JSON against the installed `deepspeed` docs at https://www.deepspeed.ai/ before the first multi-node night.

## Checklist

- [ ] Single-GPU loss matches the distributed loss at step 1
- [ ] `fully_shard` applied bottom-up, optimizer created after
- [ ] bfloat16 without a scaler, fp16 with one
- [ ] `dcp.save` includes optimizer and step
- [ ] SIGTERM saves
- [ ] Data version is an argument, not an ambient directory
