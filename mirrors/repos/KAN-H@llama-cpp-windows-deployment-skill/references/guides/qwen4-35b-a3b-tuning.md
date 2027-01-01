# Qwen4-35B-A3B（qwen4exp）16GB 实机部署与调优档案

> 日期：2026-12-05 ｜ 硬件：RTX 5060 Ti 16GB + 47.37 GiB RAM（提交上限 **79.37 GiB**：48,508 MiB 物理 + 32,768 MiB 页面文件）＋ Ultra 7 270K Plus 24C/24T
> **更新**：2026-12-31（b13810）100 t/s 冲刺：冠军 `n-cpu-moe 32` + `MTP n-max 4` + `threads 24` = **100.7@8K（单针）/ 92.1@45K / 85.6@190K**；moe-cache 四重死刑；engram 精度 A/B（Q8_0 锁定）；preset→ini 覆盖机制。见 §3.7/§3.8 与 `sessions/20261231-qwen4-100tps-sprint-report.md`
> 平台：Windows 11 + llama.cpp **1.1.1-dev build 12977**（commit 1579b0254）
> 模型：`unsloth/Qwen4-35B-A3B-GGUF` `UD-Q4_K_XL`（23.02 GiB 主体 + 10.73 GiB engram + 0.84 GiB mmproj-BF16）
> 数据：部署侧 `plan/qwen4/_qwen4_results.json` + `plan/qwen4/qwen4-35b-a3b-tuning-1.md`

---

## 0. 一句话结论

**现役冠军（2026-12-31，b13810）**：262K + `n-cpu-moe 32` + 内嵌 MTP `n-max 4` + `threads 24` + `mmap/lazy` engram Q8_0 + `parallel 1` + `b1024/ub1024`：
**decode 100.71@8K（单针）/ 92.1@45K（双针均值 [90.6, 93.68]）/ 85.63@190K**，prefill 1,247@45K / 1,074@190K，VRAM **14,058 MiB（余 1,993）**，提交 ~28.6 GiB；LoRA scale 1 常驻。

**历史锚点（2026-12-05，b12977，16.5K prompt）**：n-cpu-moe 34 + n-max 2 → decode 72.6 / prefill 967，VRAM 13.7 GB（余 2.2 GB），提交 33 GiB——已被 12-31 冠军替代，保留作对照。

**16GB 卡不要用 `-ngl` 当 MoE 杠杆**：社区同卡 `-ngl 20–22` 只有 20.5 t/s；`n-cpu-moe` + 张量表预算才能到 60+。

**两个"白捡"的 prefill 杠杆**（2026-12-05 复核实测，同一 16.5K prompt、只改一个变量）：

| 变更 | prefill | decode | 代价 |
|---|---:|---:|---|
| 旧稿 `ub512` → **`ub1024`**（batch 保持 1024） | 672 → **967**（+44%） | 68.1 → 72.6 | +540 MiB 显存 |
| 再换 `--load-mode none`/`dio` | 967 → **1525/1550**（+58%） | 72.6 → 75.4/75.7 | 提交 33 → **49.8 GiB** |

**decode 上不到 100 不是漏了一个开关，但也不是"16GB 不可能"**。本机实测：把专家卸载从 34 层降到
26 层只到 84.6（+16%），再降到 20 层显存只剩 342 MiB、反而掉回 77.9；`-t 8` 更慢（63.5）——
瓶颈是 CPU 侧专家权重的**内存带宽**。同 build 在 **RTX 5090 32GB** 上
`-ncmoe 20 -lm none -n-max 3`、44K prompt 也只有 **prefill 3520 / decode 62.8**。
`--moe-cache-mib` 在 64K 上重测仍是负收益（见 §3.6）。

⚠️ **引用第三方数字必须带模型和工况**：网上 130–160 t/s 那类截图来自 **Strata 引擎 + 另一规模的模型**
（专家集约 72 GiB、全部驻显存，需要 32GB 卡；同一篇文章里它在 12GB 卡上只有 7–8.5 t/s）——
**不能拿它当 Qwen4-35B 的对照**，也不能反推"用 llama.cpp 永远拿不到"。
Unsloth 也给过"16GB + `--moe-cache-mib` ≈ 127 t/s"，本机未复现、其条件未公开。
**结论只到这一步（12-31 更新）：本机 16GB / 262K / n-cpu-moe 32 / MTP4 / threads 24 的工作点实测 92.1 t/s@45K、85.6@190K、100.7@8K（单针）；12-05 的 n34/MTP2@16.5K = 72.6 t/s 是历史锚点；换工况必须重新测。**

---

## 1. 模型结构（GGUF 实读）

| 项 | 值 |
|---|---|
| arch | `qwen4exp` |
| 层 | 41 = 40 解码 + 1 MTP（`blk.40`） |
| 布局 | 10 ×（3 × Gated DeltaNet → MoE + 1 × Qwen Sparse Attention → MoE） |
| MoE | 256 专家，8 routed + 1 shared，FFN 512 |
| 隐藏/词表 | 2048 / 248,320 |
| Gated Residual | 4 分支，low-rank 256（`hc_*`） |
| QSA | 16 Q / 2 KV heads，head_dim 256；indexer 4Q+1K，head_dim 128；预算 2048 token |
| engram/PLE | layer 2，10M bigram/trigram，20.5B 参数；**单张量 `per_layer_token_embd.weight`，10.73 GiB IQ4_NL，在 shard 2** |
| MTP | 1 层 2B，内嵌 `blk.40.nextn.*`，**无独立草稿文件** |
| 原生 ctx | 1,048,576 |
| mmproj | 447M，768/16/merge2（图片 token = (W/32)×(H/32)） |

**关键推论**：KV 只在 10 个 QSA 层；30 个 DeltaNet 层是固定大小 recurrent state。
所以 262K q8_0 KV 只比 64K 多约 **1.4 GiB** —— 这是 16GB 能上 262K 的根本原因。

---

## 2. 参数

### 2.1 Auto（新架构兜底，先跑通）

```ini
ctx-size = 65536
parallel = 1
load-mode = mmap
lazy-mode = on
image-min-tokens = 1024
image-max-tokens = 1024
temp = 1.0 ; top-p 0.95 ; top-k 20 ; min-p 0
```
**不写** `n-cpu-moe`、`n-gpu-layers`、`override-tensor`，由 `--fit` 自动分层。

> ⚠️ Auto 档加 `-ot per_layer_token_embd=CPU` 会让 `common_fit_params()` 直接 abort（FND-066），
> 实测把 23GB 权重全塞进 16GB 卡：VRAM 16,016 MiB（余 295）、decode **5.3 t/s**。
> 去掉 `-ot` 后 fit 正常：VRAM 14,202 MiB（余 2.1GB）、decode 33.8（短序列）/ 46.7 t/s（探针）。
> `-ot` 只属于已经测过 `n-cpu-moe` 的 Tuned 档。

### 2.2 262K Agent 主力

```ini
ctx-size = 262144
parallel = 1
n-cpu-moe = 32 ; 12-31 冠军（34=12-05 历史工作点；n32 +1.9 t/s@45K，显存余量 3.0→1.9 GiB，视觉 OOM 回退 34）
n-gpu-layers = 99
batch-size = 1024
ubatch-size = 1024
cache-type-k = q8_0
cache-type-v = q8_0
load-mode = mmap
lazy-mode = on
override-tensor = per_layer_token_embd=CPU
spec-type = draft-mtp
spec-draft-n-max = 4 ; 12-31 冠军（mtp3 +7.2%@45K；mtp4 再 +5% 且 190K +12.2 vs n34+mtp3；12-05「n-max 3 打平」是 16.5K 短上下文工况）
spec-draft-n-ubatch = 64
threads = 24 ; 20→24 零增益，中性保留（冠军配置含它）
cache-ram = 4096
ctx-checkpoints = 8
reasoning-format = deepseek
reasoning-effort = high
image-min-tokens = 1024
image-max-tokens = 1024
temp = 1.0 ; top-p 0.95 ; top-k 20 ; min-p 0
```

采样：thinking `1.0/0.95/20/min_p 0`；non-thinking `0.7/0.80/20/presence 1.5`。
`reasoning_effort`：`xhigh|high|low|off`；`preserve_thinking` 默认开。
输出预算：reasoning ≤ 262,144，final ≤ 131,072。

### 2.3 换 engram 精度（`--ple`，b12977 已实测）

engram 就是最后一个分片（`-00002-of-00002.gguf`）。**不要直接替换同名文件** —— 不同精度的张量尺寸不同，
分片头里的 `split` 偏移对不上。正确做法是 `--ple`（= `--shard`，本 build 两个名字同义）：

```bat
:: 1) 把 engram 放到模型目录"之外"（scan_chat 按 *.gguf 认模型：官方 .gguf_file 后缀不会被收，
::    但改名成 .gguf 塞进去就会多出一个假模型；放子目录则 ini 里会多一个 rel 段）
::    engram\Qwen4-35B-A3B-engram-Q8_0.gguf_file
:: 2) ⚠️ 原分片 -00002-of-00002.gguf **先保留**（见下）
:: 3) 给**每一个**引用这个主模型的条目都加一行 ple（当前是 Q10 与 Q12 两个段）：
::    ple = <models-dir>\qwen4-engram\Qwen4-35B-A3B-engram-Q8_0.gguf_file
:: 4) 重启 Router，确认两个条目的子进程 argv 都带 --shard
:: 5) 全部验证通过后，才轮到"要不要删原分片"这个独立决定
```

> ⚠️ **不要照旧稿"删掉 shard 2 再加 ple"**。Q10（Auto）与 Q12（Tuned）共用同一个
> `-00001-of-00002.gguf`，而 **Q10 的 params 里没有 `ple`** —— 删掉分片 2 后 Q10 就拿不到
> engram 张量，加载报错。正确顺序是：**保留原分片 → 两个条目都补 `ple` → 各自验证 → 再决定清理**。
> 清理时也应先确认没有任何条目/脚本/备份还引用旧分片。

验收日志：`tensor per_layer_token_embd.weight (size = 10986 MiB) lazy read enabled` + `/health` = 200。
**实测范围**（2026-12-05 复核后收紧）：用**现有 IQ4 分片**作为外部 `--ple` 文件能加载；
写成 Router preset 的 `ple = <file>` 时 Router 会渲染成子进程的 `--shard <file>`（`/v1/models` 可见）。
**未实测**：Q5_1 / Q8_0 / BF16 的 `engram-*.gguf_file` 端到端推理 —— 换精度后必须自己跑一次
短问答 + 一次长上下文检索，再决定是否投产。
`load-mode mmap` / `lazy-mode on` / `-ot per_layer_token_embd=CPU` 保持不动 —— engram 依旧是按需读。

可选精度（Unsloth 官方，相对 BF16 的 RMSE / 在 UD-Q4_K_XL 上的 mean KLD）：

| 文件 | 大小 | 说明 |
|---|---:|---|
| `engram-IQ4_NL` | 11.52 GB | 就是 Q4 分片里那张；KLD 0.0375（基准） |
| `engram-Q5_1` | 15.36 GB | 与 UD-Q5 各档同表；KLD 0.0358 |
| `engram-Q8_0` | 21.76 GB | **性价比最高**：KLD 降约 6%（→0.0352） |
| `engram-BF16` | 40.96 GB | 相对 Q8_0 无收益 |

⚠️ 换大精度后**必须保持 mmap**：15–22 GB 若走 `load-mode none` 会全部变成常驻私有提交。

### 2.4 换量化（Q4 → Q5/Q6/Q8，或往下 Q3）

**估算法**：先在现有量化上扫 `n-cpu-moe` 拿到「每层代价」，再按张量表把每层专家字节换掉。
Q4 锚点（262K / ub1024 / mmap / MTP2 / 16.5K prompt；**12-05 b12977 历史锚点，12-31 冠军 n32+mtp4 见 §3 主表**）：`n34` 13,720 MiB / 72.6 t/s / 967 prefill，
`n36` 12,596 / 67.3 / 861，`n40` 10,350 / 64.4 / 817 ⇒ **562 MiB 每层**，
吞吐 ≈ `1/(CPU层数 × 每层专家字节)`（用 34→40 在同一量化内验证，误差 4%）。

> ⚠️ **除 UD-Q4_K_XL 外，下表所有速度都是外推估算 —— 本机只实测过 Q4。**
> 目前能确认的只有两点：① Q4 上的显存斜率 562 MiB/层；② **同一量化内部** 34→40 的吞吐公式误差约 4%。
> 跨量化时「每层专家字节 / engram 精度 / MTP 头精度」会同时变化，线性外推只能给方向，不能当承诺。
> 真要换量化，按 §5 的命令在新档上重扫 `n-cpu-moe` 并实测。

| 量化 | 专家/层 | 原生下载 | 建议 n | decode 估 | prefill 估 | 常驻权重 | 结论 |
|---|---:|---:|---:|---:|---:|---:|---|
| UD-Q3_K_XL | 397 MiB | 30.9 GB | 32 | **~100** | ~1,350 | 18.1 GiB | 想快就往下走 |
| UD-Q4_K_XL | 523 MiB | 36.2 GB | 34 | 72.6 实测 | 967 实测 | 23.0 GiB | 现役（12-05 b12977 锚点；12-31 b13810 冠军 n32+mtp4 = 92.1@45K / 85.6@190K 见 §3） |
| UD-Q5_K_S | 540 MiB | 41.3 GB | 35 | ~68 | ~910 | 24.1 GiB | **唯一接近免费的一步** |
| UD-Q5_K_XL | 591 MiB | 43.2 GB | 35 | ~62 | ~832 | 25.9 GiB | 可接受 |
| UD-Q6_K_XL | 644 MiB | 52.2 GB | 37 | ~54 | ~722 | 28.4 GiB | NVMe 放不下原生包 |
| UD-Q8_K_XL | 838 MiB | 62.3 GB | 40 | ~39 | ~513 | 37.7 GiB | 内存直接不够 |

三条硬约束（比速度先卡住）：

1. **只有 C:/D: 是 NVMe，E:/F: 是机械盘**。engram 靠 `mmap+lazy` 按 token 随机读，
   放 HDD 上必崩速度。D: 剩余空间要够装**整包**或"权重 + 复用已有 IQ4 engram"。
2. **内存**：Q8 = 37.7 GiB 权重 + 10.7 GiB engram = 48.4 GiB > 47.4 GiB，
   engram 缓存不住 ⇒ 每 token 回 SSD 读。**该档的 ~39 t/s 是外推估算，不是实测**（本机从未下载 Q8），
   也没把"页面缓存装不下"的额外代价算进去。
3. **MTP 头随量化变大且常驻显存、不被 `n-cpu-moe` 覆盖**：Q4 的 Q5_K 0.59 GB → Q5 的 Q6_K 0.71 →
   Q6/Q8 的 Q8_0 0.92 / BF16 1.72。

收益侧的数字**全部来自上游量化基准表**（Unsloth，本机未复跑）：任务准确率从 Q3 到 Q8 基本持平
（94.0/95.0/95.3/95.0/94.9/94.8，全在 ±1 pt 内，Q4 在 32/64/128K RULER 已 1.000），
只有 mean KLD 在降（0.0375 → 0.0319 → 0.0278 → 0.0247 → 0.0171）。
⇒ **就这些基准而言**，Q5/Q6/Q8 买到的是更低的分布误差，而不是更高的任务成功率；
但"更低分布误差能否转化为 Agent 任务成功率"**没有本地证据**，不要写成结论。
另：`Q5_K_S 的 −15% KLD` 属上游权重表数值，本轮未逐项核对；而 engram 表里 IQ4_NL→Q5_1 只有约 **−4.5%**，
两张表不是一回事，引用时别混。

⚠️ 换任何量化都要**重新扫 `n-cpu-moe`**（34 是 Q4 的标定值），并确认新 engram 没有和旧的叠在盘上；
复用旧 engram 时用 §2.3 的 `ple`，别把两个 engram 都塞进模型目录。

---

## 3. 实测

| 配置 | ctx | MTP | decode t/s | prefill t/s | VRAM MiB | 提交 GiB | 接受率 |
|---|---:|---:|---:|---:|---:|---:|---:|
| Auto | 65536 | 0 | 46.68 | 623.9 | 14,238 | 32.8 | — |
| Auto | 65536 | 1 | 58.46 | 513.0 | 14,570 | 33.8 | 0.671 |
| n24 | 65536 | 1 | 70.8 | 536.6 | 14,888 | 34.1 | 0.954 |
| n28 | 65536 | 1 | 65.95 | 474.4 | 12,640 | 31.8 | 0.938 |
| n32 | 65536 | 1 | 61.43 | 414.0 | 10,398 | 29.7 | 0.938 |
| **n34** | **262144** | **1** | 51.74 | 684.4 | 13,178 | 33.5 | 0.676 |
| **n34** | **262144** | **2** | **60.19** | 686.5 | 13,180 | 32.0 | 0.725 |
| n34 短测 | 262144 | 1 | 61.05 | 394.1 | 13,178 | 32.0 | 0.969 |
| n34 短测 | 262144 | 2 | 66.05 | 389.2 | 13,180 | 32.2 | 0.788 |

262K 加载下限：n28=16,004 MiB（余 307，太紧）、n30=15,164、n32=14,040、**n34=12,916（余 3,395，选它）**（12-05 口径；12-31 冠军改 n32=14,040，见 §3.7/冲刺报告）。

**复核 A/B（同一 16,560-token prompt，262K ctx / n34 / MTP2，每项只改一个变量）**：

| 变更 | prefill | decode | VRAM | 提交 |
|---|---:|---:|---:|---:|
| 旧定稿 b1024/**ub512**/mmap | 672 | 68.1 | 13,180 | 32.9 |
| **b1024/ub1024**/mmap ← 12-05 采用 | **967** | **72.6** | 13,720 | 33.3 |
| **12-31 n32/mtp4/t24（冠军）** | **1,247@45K** | **92.1@45K / 85.6@190K / 100.7@8K 单针** | 14,058 | ~28.6 |
| 12-31 n34/mtp3/t24（对照） | 1,238@45K | 85.3@45K / 73.4@190K | 12,932 | — |
| 12-31 n32/mtp3/t24（对照） | 1,292@45K | 87.7@45K | 14,056 | — |
| 12-31 n31/mtp3/t24（对照） | 1,275@45K | 84.9@45K | 14,610 | — |
| ＋ `load-mode none` | 1,525 | 75.4 | 13,720 | 49.9 |
| ＋ `load-mode dio` | 1,550 | 75.7 | 13,720 | 49.8 |
| b2048/ub2048 | 1,241 | 64.5 | 14,830 | 34.1 |
| ＋ `moe-cache-mib 2000` | 888 | **42.4** | 15,718 | 35.0 |
| `-t 8`（其余同 ub1024） | 965 | 63.5 | 13,720 | 32.7 |
| MTP n-max 3 | 973 | 73.5 | 13,720 | 32.8 |

结论：**prefill 主要丢在 `-ub`（512→1024，+44%）和加载方式（`mmap`→`none`，再 +58%）上**；
`-t` 往大取（20 优于 8）；MTP 3 与 2 打平（⚠️ **后被 2026-12-31 b13810 推翻**：45K/190K 工况 mtp3 +7.2%@45K、
mtp4 再 +5% 且 190K +12.2（相对 n34+mtp3）→ 现役 n-max 4，见 §3 主表与 §3.8；旧数据是 16.5K 短上下文工况）。
默认保持 `mmap`（47.4 GiB 物理内存装不下 33.8 GiB 模型的
私有提交 + IDE/浏览器），整机专用时再切 `none`（提交余量实测 29 GiB）。

> ⚠️ **机制更正**：这组数据里 `b=1024 / ub=512` 是合法组合，**没有触发** `n_ubatch > n_batch` 的 clamp。
> 真实机制是 ubatch 越大，CPU 侧专家每层的搬运次数越少（按 ubatch 摊销）。
> "clamp" 规则本身仍然成立（`-ub` 大于 `-b` 时会被静默压回），但不要拿它解释这条 A/B。

### 3.6 `--moe-cache-mib` 在 64K 上重测：仍然有害（2026-12-05 复核）

262K 上只剩 ~2.2 GiB 显存，2000 MiB 缓存只覆盖约 8.7% 专家，所以那次 −42% 可能只是"缓存太小"。
把上下文降到 **64K**（加载后仅 9,136 MiB，余量 ~7 GiB，够放大缓存），其余参数不动，
两个方向各跑一遍以剥离顺序效应：

| moe-cache-mib | decode 第1轮 | decode 第2轮（逆序） | prefill 第1/2轮 | VRAM 峰值 |
|---:|---:|---:|---:|---:|
| **0（关闭）** | **71.80** | **72.68** | 855 / 960 | 9,438 |
| 3000 | 50.53 | 54.76 | 906 / 970 | 12,436 |
| 4000 | 60.83 | 62.53 | 918 / 963 | 13,438 |

- **decode 下降 14%–30%**（以同轮 cache=0 为基准），两轮不同顺序都复现 ⇒ 不是"262K 空间不够"造成的，
  是该机制在本配置上净负收益。
- **prefill 没有可测收益**：同一配置跨轮差异（≈50 t/s）比三种缓存之间的差异还大；批次差异来源未定
  （页面缓存 / 时钟状态都可能），所以不能用 prefill 支持或否定这个开关。
- 3000 比 4000 更差（非单调）⇒ 不是"越大越好"的简单曲线，**不要靠调大小去救它**。
- 顺带交叉验证：64K / cache=0 的 decode 72.68 与 262K 档的 72.62 几乎相同 ⇒ **ctx 大小不影响 decode**（⚠️ 后被 2026-12-31 修正：45K→190K decode 92.1→85.6、45K→100K -13%，ctx 确实影响 decode，见 §3.8；12-05 的「不影响」仅在 64K↔262K 的 mtp2 窄区间成立），
  决定 decode 的是"有多少专家必须留在 CPU"。
- Unsloth 文档给过"16GB + `--moe-cache-mib` ≈ 127 t/s"；**本机未能复现**，其测量条件也未公开，
  不能当作本机的可达目标 —— 引用时必须带工况。
- ⚠️ **2026-12-31（b13810）moe-cache 四重死刑确认**：`1536 MiB = -49%`（40.6 vs 81.5@45K，n32+mtp2）、`512 MiB = -58%`（36.0 vs 85.3@45K，n34+mtp3）。叠加 12-05 的 2000=-42% 与 11-15 的 256-1024=-31~-41%，**四次独立实测全部负收益，`moe-cache-fit` 不必再试（同一机理）**。机理：256 专家 × 每 token 8 routed，命中率必然低；miss 开销 + PCIe 搬运 + 显存挤压（余量 3,119→463 MiB）三重打击。

### 3.7 engram 精度 A/B：Q8_0 锁定定律（2026-12-31，b13810）

UD3.5 的 engram（`per_layer_token_embd`，20.5B 参数）每 token 全量过，**瓶颈是反量化算力，不是字节数**：

| engram 档 | 大小 | 45K decode | 190K decode | 判词 |
|---|---:|---:|---:|---|
| **Q8_0（现役）** | 20.27 GB | **87.7**（n32+mtp3）/ 92.1（n32+mtp4） | 85.6（n32+mtp4） | 反量化≈免费（int8×scale），越大越快 |
| Q5_K_XL（shard2 14.31 GB，n34+mtp3 同条件） | 14.31 GB | **60.8（-29%）** | 73.7 ≈ Q8 的 73.4 | 190K 时 KV 注意力带宽接管，engram 量化无关紧要 |
| Q5_K_XL 全家桶（主专家也 Q5，n30+mtp3） | 25.93+14.31 GB | **19.0**（prefill 730） | — | 主专家反量化全付费，地狱 |

**定律**：engram 精度越高 → 反量化越便宜 → decode 越快，直到页缓存装不下为止。本机 free_phys 24-26 GiB > 20.27 GB（Q8_0）→ 刚好装下，甜点。**不要为了省 6 GB 换 Q5**——省下的搬运抵不上反量化亏损。
**190K 例外**：KV 注意力带宽接管瓶颈后 engram 量化无差别（73.7 vs 73.4）——长上下文提速方向是 MTP 深度（§3.8），不是 engram 精度。

### 3.8 长会话衰减解剖 + MTP4 击穿（2026-12-31）

用户观察「长时间运行掉到 ~60 t/s」，三因子叠加（全部实测）：

1. **上下文增长**：45K→100K decode -13%（79.6→69.0，n34+mtp2）。KV 注意力带宽物理项。
2. **缓存驱逐风暴**：190K 会话 3.4 GiB prompt-cache 条目挤爆 `cache-ram 4096`，`making room for prompt cache entry` ×10+，检查点（68 MiB/个）反复擦除重建，单探针 wall 拖到 400-500s（纯 decode 只需 ~10s）。
3. **MTP 长上下文失效**：mtp3 @190K 零增益（73.4 vs mtp2 73.3-75.0）；**mtp4 才击穿**（85.6，相对 n34+mtp3 +12.2；S5 n32+mtp3@190K 未测，归因为 n32×mtp4 组合而非纯 mtp4）。

**衰减曲线（n32+mtp4+t24 冠军）**：8K → 100.7（单针）/ 45K → 92.1 / 190K → 85.6。对比用户持续长会话观察的 ~60：190K **+43%**。

**治理**：① 长会话定期 /compact 或开新会话（190K+ 会话本身就是衰减源）；② `cache-ram` 4096→8192（llama 默认值，治驱逐风暴=治 TTFT，未实测，RAM 余量够）；③ 避免单会话持续 >150K token。

**MTP 深度阶梯（45K，同语料）**：mtp2 79.6（n34）→ mtp3 85.3（+7.2%）→ n32+mtp3 87.7 → **n32+mtp4 92.1（+5%）**。MTP5 未测（预估 +2-3%）。显存零成本（草稿 ubatch 64 不变）。

复现（可移植、纯 stdlib）：[`../../scripts/qwen4-tuning/moecache_ab.py`](../../scripts/qwen4-tuning/moecache_ab.py)
｜原始数据：[`../../scripts/qwen4-tuning/moecache-ab-2026-12-05.json`](../../scripts/qwen4-tuning/moecache-ab-2026-12-05.json)

Router 端到端：Q12 加载+短问答 6.7 s；视觉 96×96 红图 → “Red”（1,062 prompt token）；工具
`get_weather({"city":"Paris"})`；**90K prompt prefill 548 t/s 的那次 argv 是 MTP n-max 1**（
`logs/qwen4-router-test.log` 第 39–40 行），不要记成 MTP2；同前缀第二问 cached 89,548 → 2.0 s。

---

## 4. 十一个坑（都踩过）

1. **shard 2 是 engram，不是第二个模型**：`-00002-of-00002.gguf` 只有
   `per_layer_token_embd.weight`。只传 shard 1；生成器要把后续 shard 放进 `shards`。
2. **`--load-mode none` 会压掉 per-model**：CLI > 段 > `[*]`。把 load-mode 放进 `[*]`，
   Qwen4 段覆盖成 `mmap`；否则 10.73 GiB engram 进 RAM，提交约 +11 GiB。
3. **`n-gpu-layers` 会杀死 `--fit`**（FND-033）：Auto 档必须不写 ngl；生成器把 ngl 从 `[*]` 移到各模型段。
4. **`--fit` 与 `n-cpu-moe` 互斥**（FND-066）：Tuned 档不要指望 fit；n-cpu-moe 是显式预算。
   ⚠️ fit 在带显式 `-ot`/`n-cpu-moe` 时**只做投影**：投影越线会打印
   `failed to fit params ... tensor_buft_overrides already set by user, abort`。
   **这个 abort 只表示 fit 放弃调整，不等于服务起不来** —— 实测同一份日志里 abort 之后模型照样
   `model loaded`，并完成了 16,560-token prefill + 192 token 生成。它最终能不能跑，取决于**你自己写的
   显式参数**放不放得下，所以仍然要按 n-cpu-moe 阶梯算预算。
   `--fit-ctx` 只是"fit 允许缩到的最小 ctx"，**不是** 262K 的显存保险。
5. **`-b`/`-ub` 要一起理解**：`n_ubatch` 超出 `n_batch` 会被**静默压回**（规则成立，只调 `-ub` 无效），
   但 Qwen4 那组 672→967 的 A/B 是 `1024/512` → `1024/1024`，**并没有触发 clamp** ——
   收益来自 ubatch 变大后每个 ubatch 摊销的专家搬运更少。
   实测 1024/1024 最优；2048/2048 反而 decode −11% 且显存只剩 1.1 GB。
6. **#33673**：`draft-mtp` n-max≥2 + `parallel≥2` → CUDA illegal memory access。
   Qwen4 固定 `parallel 1`；n-max 1→2 +16%（12-05），12-31 b13810 判词更新为 **n-max 4**（mtp3 +7.2%@45K、mtp4 再 +5% 且 190K +12.2，见 §3.8）。
7. **#30307（旧 build）**：qwen4exp + MTP + mmproj 图像请求 abort。b12977 实测 1 张图通过；
   升级后先跑一张图再上生产，大图用 `image-max-tokens 1024`。
8. **换 engram 精度别覆盖分片文件**：见 §2.3，用 `--ple` 并且把 engram 放到模型目录之外。
9. **HDD 直跑模型 = IO 假死（2026-12-31 实锤）**：WD40EZZX 4TB 监控盘，40 GB 加载后 4 MB 冷读挂数分钟；robocopy /J 对冷读大文件同样卡死（29 分钟 CPU 0.97s）。**模型一律 SSD，HDD 只当仓库**；从 HDD 拷模型先做小块读测试。
10. **手改 ini 会被「同步启动器」覆盖**：`models-config.ini` 是 `preset-overrides.json` 的生成物（update_launchers.py render，DEC-001 是新模型确认门）。面板同步重渲染 ini → 手改必丢（12-31 实锤：mtp3/t24/n32 被刷回 n34/mtp2）。**改参数走 preset `params` + `tuning.measured_realctx` append**（derive 保留现值）。
11. **n-cpu-moe 不是越小越好**：n31+mtp3 = 84.9 < n32+mtp3 = 87.7（12-31）。41 层专家字节非均匀（blk.24-39 是 562 MiB 重层），甜点 n32 是实测出来的，别外推。

---

## 5. 命令

```bat
:: 探针
python launcher\update_launchers.py --arch-probe Qwen4-35B-A3B-UD-Q4_K_XL --chat <models-dir>
:: 接入（预览 → 写）
python launcher\update_launchers.py --add-model <dir> --minimal --chat <models-dir>
:: 调优
python plan\qwen4\_qwen4_probe.py --tag n34-262k-mtp2 --ctx 262144 --ncmoe 34 --mtp 2 --kv-unified --chars 93000
```

---

## 6. 升级 build 后的验收

1. `llama-server --version` 记录 build/commit。
2. `--arch-probe` 看 arch/engram/MTP/分片是否仍识别。
3. 一张图 + 一次工具调用 + 一次 90K prompt（cached 命中）。
4. `--check` = 0、`_refactor2_regression.py --strict` 全 PASS。
5. VRAM 余量 >3 GB、提交 <60 GiB、无 CUDA error。
