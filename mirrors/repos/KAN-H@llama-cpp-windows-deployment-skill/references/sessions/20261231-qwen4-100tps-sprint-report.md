# 2026-12-31 · Qwen4-35B-A3B UD3.5 100 t/s 冲刺实测报告

> 硬件：RTX 5060 Ti 16GB + Ultra 7 270K 24C/24T + 47.4 GiB RAM（提交上限 ~79.4 GiB）｜Windows 11
> llama.cpp **b13810**（v1.1.1-dev）｜模型：`Qwen4-35B-A3B-UD`（qwen4exp，41 层，256 专家，engram 20.5B 参数在 shard2）
> 探针协议：`<llama-cpp-dir>/logs` Niah 语料切片，45K prompt（45,465 tok）×2 + 关键态 190K（180,071 tok）×1，
> `temp 0`、`ignore_eos`、`n_predict 192`、`cache_prompt false`，decode 取 API `timings.predicted_per_second`。
> 前序：`20261205-qwen4-35b-a3b-tuning-report.md`（落地）、`20261129-v110-governance-report.md`（速度倒挂归因）。

---

## 1. 现象与任务

用户观察：日常使用 decode **长时间运行掉到 ~60 t/s**；要求稳定 100 t/s，约束：不降精度、不砍上下文/KV，engram Q8_0 锁定优先；授权 Q5 engram A/B；LoRA scale 1 常驻。

## 2. 根因解剖（「掉到 60」= 三因子叠加）

| 因子 | 证据 | 量级 |
|---|---|---|
| 上下文增长衰减 | 45K→100K：79.6→69.0（n34+mtp2 同语料） | -13% |
| 缓存驱逐风暴 | 190K 会话 3.4 GiB prompt-cache 条目挤爆 `cache-ram 4096`；`making room for prompt cache entry` ×10+；检查点 68 MiB/个反复擦除重建；单探针 wall 400-500s（纯 decode 只需 ~10s） | wall 拖 40 倍 |
| MTP 长上下文失效 | mtp3 @190K = 73.4 ≈ mtp2 的 73.3-75.0（零增益）；昨晚真实会话 draft acceptance 0.69-0.99 波动 | 长上下文投机红利消失 |

新鲜 190K 探针是 73-75；**持续长跑会话被驱逐拖进 60 区间**——用户的 60 不是模型坏了，是会话太大。

## 3. 全杠杆实测表（13 态 + T1 加载失败对照，b13810）

| # | 配置 | 45K decode | 190K decode | prefill@45K | 显存 used/free MiB | 判词 |
|---|---|---|---|---|---|---|
| 基线 | n34 mtp2 t20（面板默认） | 77.5-79.6 | 73.3 | 1,083-1,232 | 13,076/2,975 | 历史工作点 |
| S1 | n32 mtp2 t20 | 81.5 [81.52, 81.49] | 74.95 | 1,267-1,288 | 14,056/1,995 | n32>n34 +1.9 |
| S2 | n34 mtp2 t24 | 79.6 [79.67, 79.5] | — | 1,234-1,236 | 12,932/3,119 | 线程 20→24 零增益 |
| S3 | n34 mtp3 t24 | 85.3 [85.47, 85.18] | 73.39 | 1,237-1,240 | 12,932/3,119 | MTP3 +7.2%@45K，190K 中性 |
| S4 | n34 mtp3 + moe-cache 512 | **36.0** [35.97, 35.88] | — | 1,241-1,245 | 13,504/2,547 | -58% |
| S2v1 | n32 mtp2 + moe-cache 1536 | **40.6** [40.89, 40.37] | — | 1,267-1,274 | 15,588/463 | -49% |
| S3v1 | n32 mtp3 + moe-cache 1536 | 48.4（单针） | — | 1,273 | 15,700/351 | 毒基座上 MTP3 +8 |
| S5 | n32 mtp3 t24 | 87.7 [87.82, 87.61] | 未测 | 1,291-1,293 | 14,056/1,995 | |
| S6 | n34 mtp3 + **Q5 engram**（shard2 14.31 GB） | **60.8** [60.34, 61.3] | **73.69** | 1,233-1,234 | 12,932/3,119 | -29%@45K；190K 中性 |
| T1b | **Q5 全家桶**（主专家也 Q5）n30 mtp3 | **19.01** | — | 730 | — | 反量化地狱 |
| T1 | Q5 全家桶 n32 | 加载失败（显存溢出） | — | — | — | |
| **T2** | **n32 mtp4 t24** | **92.1** [90.6, 93.68] | **85.63** | 1,242-1,252 | 14,058/1,993 | **冠军** |
| T3 | n31 mtp3 t24 | 84.9 [84.54, 85.33] | — | 1,275 | 14,610/1,441 | n31 输 n32 |
| 活体 | 冠军配置 8K 快针 | **100.71**（单针） | — | 1,224@8K | — | 短上下文破百 |

## 4. 杠杆判词（逐条）

1. **n-cpu-moe 32 > 34 > 31**：n32 比 n34 +1.9（mtp2 同条件）；n31+mtp3 = 84.9 < n32+mtp3 = 87.7。41 层专家字节非均匀（blk.24-39 是 562 MiB 重层），**甜点是实测出来的，别外推**。n30 在 mtp3 下显存 16,020 打满崩溃（12-30 实锤），不可用。
2. **MTP n-max 阶梯**：mtp2 79.6 → mtp3 85.3（+7.2%@45K）→ n32+mtp3 87.7 → **n32+mtp4 92.1（+5%）**。mtp3 在 190K 零增益，**mtp4 在 190K +12.2**（85.6 vs n34+mtp3 73.4；S5 n32+mtp3@190K 未测，归因为 n32×mtp4 组合而非纯 mtp4）。显存零成本。MTP5 未测（预估 +2-3%）。**12-05「n-max 3 与 2 打平（接受率 0.42）」是 16.5K 短上下文工况，被推翻。**
3. **线程 20→24**：零增益（79.6 vs 79.6）。CPU 专家带宽不是线程数瓶颈；t24 中性保留。
4. **moe-cache 四重死刑**：1536=-49%、512=-58%（本次）、2000=-42%（12-05）、256-1024=-31~-41%（11-15）。机理：256 专家 × 每 token 8 routed，命中率必然低；miss 开销 + PCIe 搬运 + 显存挤压（余量 3,119→463 MiB）三重打击。`moe-cache-fit` 不必再试（同一机理）。**社区/上游排第一的杠杆在本机实测垫底。**
5. **engram 精度 A/B（用户授权项）**：Q8_0 锁定正确。Q5_K_XL engram = -29%@45K（60.8 vs 85.3 同条件）、190K 中性（73.7≈73.4）；Q5 全家桶 = 19.0@45K。**engram 每 token 全量过，瓶颈是反量化算力不是字节数**——Q8_0 反量化≈免费，越大越快，直到页缓存装不下（20.27 GB < free_phys 24-26 GiB，甜点）。190K 时 KV 注意力带宽接管，engram 量化无差别。
6. **E 盘机械盘直跑模型 = IO 假死**：WD40EZZX 4TB 监控盘，40 GB 加载后 4 MB 冷读挂数分钟；robocopy /J 对冷读大文件同样卡死（29 分钟 CPU 0.97s）。shard1 25.93 GB 靠页缓存 110s 拷完是命好。**铁律：模型一律 SSD，HDD 只当仓库；从 HDD 拷模型先做小块读测试。**

## 5. 100 t/s 判定

- **短上下文（8K）已破百**：100.71（活体单针）。
- **Q8_0 物理上限（本机实证）**：45K = 92.1，190K = 85.6。杠杆叠加账：79.6（基线）→ n32（+1.9）→ mtp3（+5.7）→ mtp4（+4.4）≈ 91.6，与实测吻合，软件杠杆榨干。
- 100 t/s @45K 差 7.9（-8%）：16 GB 显存装不下 33.8 GiB 模型，20.5B engram + 16.6 GiB CPU 专家全程 RAM/SSD→CPU 反量化→搬运，RAM 带宽 + 反量化 ALU 双重 bound。**要全上下文稳 100 换硬件**（24 GB+ 显存让 engram 上卡）。
- 用户对比：持续长会话 ~60 → 冠军 190K 85.6 = **+43%**。

## 6. 最终配置（已上线）

```ini
[Q12 Qwen4-35B-A3B-262K-MoE-IMG-MTP]
model = <models-dir>\chat\Qwen4-35B-A3B-UD-Q4_K_XL\Qwen4-35B-A3B-UD-Q4_K_XL-00001-of-00002.gguf
; shard2 = Q8_0 engram 20.27 GB（锁定）
n-cpu-moe = 32            ; 冠军（34=历史工作点；视觉 OOM 回退 34，余量 1.9 vs 3.1 GiB）
spec-draft-n-max = 4      ; +5%@45K 且 190K +12.2
threads = 24              ; 中性保留
spec-type = draft-mtp
spec-draft-n-ubatch = 64
override-tensor = per_layer_token_embd=CPU
lora = <models-dir>\chat\Qwen4-35B-A3B-UD-Q4_K_XL\lora\<lora>.gguf   ; scale 1 常驻
ctx-size = 262144
batch-size = 1024
ubatch-size = 1024
cache-ram = 4096
ctx-checkpoints = 8
load-mode = mmap
lazy-mode = on
parallel = 1              ; 红线：MTP>=2 且 parallel>=2 → CUDA IMA (#33673)
```

落盘：`<models-dir>` 侧 ini + `preset-overrides.json`（Q12 params n32/mtp4/t24 + note + `tuning.measured_realctx` append 13 条）双源头一致，面板「同步启动器」不再回退。

## 7. preset→ini 覆盖机制（本次实锤）

`models-config.ini` 是 `preset-overrides.json` 的**生成物**（`update_launchers.py` L2655 render / L2620 preset entry / L3418 DEC-001 新模型确认门）。面板「同步启动器」= 重渲染 → **手改 ini 必被覆盖**（本次实锤：mtp3/t24/n32 被刷回 n34/mtp2 默认）。正确做法：改 preset `params`（或 hub `--param-set <dir> <key> <value> --yes`），实测值进 `tuning.measured_realctx`（append-only）；derive「existing values preserved」，preset 对齐后同步不回退。

## 8. 可复用教训

1. **engram 类「每 token 全量过」的张量，精度越高反量化越便宜**——省字节的量化档可能反而更慢，A/B 必须实测。
2. **MTP 深度要按上下文长度分别测**：短上下文与长上下文的接受率/增益完全不同（mtp3 45K +7% / 190K 0%；mtp4 两边都正）。
3. **prompt-cache 驱逐是长会话隐形杀手**：wall 时间 ≠ decode 时间，分离测量才能归因。
4. **机械盘跑模型前先做小块读测试**；robocopy 卡死看 CPU 时间（0.97s/29min = 挂起）。
5. **配置有三个生效层**：客户端 > preset 生成 ini > Router CLI merge；改参数先问「这层谁覆盖谁」。
6. **扫描脚本要防单点超时**：WMI/PowerShell 查询 30s 超时在 IO 饱和时必炸，整个 sweep 陪葬——find_sub_port 这类探测要带重试。

## 9. 数据文件

- `scripts/qwen4-tuning/decode_sweep.py`（可移植扫描驱动，本次入库）
- `scripts/qwen4-tuning/sweep_results_20261231.json`（13 态脱敏快照，T1 加载失败未入 JSON）
- 原始时间线（维护者本地）：`sweep_progress.jsonl` / `sprint2_results.json` / `ctx_decay_experiment.json`