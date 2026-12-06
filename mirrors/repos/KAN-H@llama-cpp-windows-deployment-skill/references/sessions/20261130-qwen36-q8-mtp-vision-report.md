# Qwen3.6-35B-A3B **UD-Q8_K_XL** 16GB 实机调优报告（262K + 内置 MTP + 视觉）

> 日期：2026-11-30 ｜ 构建：b12843（v1.1.x）｜ 卡：RTX 5060 Ti 16,311 MiB ｜ 驱动 621.24
> 系统：Windows + 48 GiB DDR5（有效带宽约 39 GB/s）
> 面向：同卡或更小卡上「**长上下文 + MoE 专家卸载 + 内置 MTP + 视觉**」四要素同时要的部署。
> 文中路径一律用 `<llama-cpp-dir>` / `<models-dir>` 占位；数值为本机实测，换硬件只作参考点。

---

## 0. 一句话结论

**在这个模型上，`--spec-draft-n-ubatch 64` 是唯一「免费」的显存来源（-556 MiB，速度与接受率不变）；
`spec-draft-n-max` 的最优点竟然是 2 而不是 4；而「262K + MTP + 视觉」与 `--n-cpu-moe < 27` 数学上互斥。**

| 目标 | Q8_K_XL 实测结果 |
|---|---|
| 262144 ctx + 视觉 + 内置 MTP | ✅ `n_ctx_slot = 262144`，VRAM 14,974 MiB（余 1,337） |
| 解码速度 | 46.1 → **57.4 t/s**（MTP n-max 2，+24%） |
| prefill | 944 t/s（**262K + 1024/1024 + 无 MTP**；551 来自 64K + 512/512 + 无 MTP；开 MTP2 后是 897 —— 三个数工况不同，**不是单变量 A/B**） |
| 草稿接受率 | 0.63（router 实跑 0.88–0.94） |
| 显存墙 | `n-cpu-moe ≥ 34`；n=33 只剩 521 MiB ⇒ 一张图就 OOM |
| 内存 | 常驻 29.5 GiB 工作集 / 45.8 GiB 提交 ⇒ 必须 `--sleep-idle-seconds` |
| 视觉上限 | 不设限 1920×1920；**2048×2048 直接 CUDA OOM**；设 `image-max-tokens 1024` 后 6000×6000 也安全 |

---

## 1. 模型结构（读 GGUF 张量表，不是猜）

| 项 | 值 | 备注 |
|---|---|---|
| arch | `qwen35moe` | 与 Q6_K/Q4 同族 |
| block_count | **41** | 40 主层 + `blk.40` = MTP 头 |
| nextn_predict_layers | **1** | 内置 MTP，**不要**传 `--model-draft` |
| 专家 | 256 选 8，expert_ff 512，shared_ff 512 | |
| 注意力 | 16 head / **2 KV head** / key=value=256 | KV 极小 |
| `full_attention_interval` | 4 | 10 层全注意力 + 30 层线性；KV 约 **13.24 KiB/token @q8_0** |
| 量化构成 | Q8_0 33.75 GiB + **BF16 2.56 GiB** + F32 0.10 | 非专家权重是 BF16 ⇒ 比 Q6 肥 |
| 文件 | 36.40 GiB | 41 层专家合计 33.8 GiB |

### 1.1 每层专家字节是**非均匀**的（关键）

Q6_K 那版是「均匀 630 MiB/层」，Q8_K_XL 不是：

| 层 | MiB |
|---|---:|
| 0–33、35–37（37 层） | 816 |
| 34、38 | 1,056 |
| 39 | **1,536** |
| 40（MTP 头） | 816 + 40.4（非专家），**`--n-cpu-moe` 不覆盖它** |

**尾部累积（从最后一层往上数 = 决定显存的量）**：k=1→1536，2→2592，3→3408，4→4224，5→5040，
**6（n=34）→6096**，7（n=33）→6912，8→7728 …13（n=27）→11904，14（n=26）→12720。

> ⇒ 用「层数 × 均值」估算会错 0.8–1.5 GiB。**必须用累积曲线**。

---

## 2. 显存方程（三点标定，误差 ≈ 0）

```
VRAM_MiB ≈ 6689 + 13.24 × (ctx/1024) × kv_scale + (40 − n) × 816
           └ 固定项（含视觉塔 860 + MTP 头 856 + 草稿 KV 272 + 计算/图 1090）      kv_scale: q8_0=1.0 / q4_0=0.529
```

| 配置 | 方程 | 实测 |
|---|---:|---:|
| 262K / n=34 / 无 MTP | — | 13,554 |
| 262K / n=34 / MTP n-max2 / draft-ub 64 | 14,974 | **14,974** |
| 262K / n=33 / 同上 | 15,790 | **15,790** |
| 262K / n=34 / 无视觉塔 | — | 13,866（塔 = **1,108 MiB**，含图缓存） |

**MTP 的显存代价由 `draft-n-ubatch` 决定**：默认（=主 ubatch 1024）1,978 MiB；64 → 1,422 MiB；32 → 1,404 MiB。

---

## 3. MTP 调参（本节是核心）

### 3.1 `spec-draft-n-max` 曲线（反直觉：2 最优）

| n-max | decode t/s | 接受率 | mean len |
|---:|---:|---:|---:|
| 1 | 53.1 | 0.768 | 1.77 |
| **2** | **57.4** | 0.629 | 2.25 |
| 3 | 56.1 | 0.538 | 2.57 |
| 4 | 55.4 | 0.495 | 2.89 |

**为什么更大反而慢**：decode 是 CPU 专家带宽瓶颈（每 token 要搬 `n × 816 × 8/256` MiB），
MTP 每多验一个草稿 token 就要多一次 CPU 专家前向；接受率随 n-max 下降，验证成本却不是线性的。
⇒ **带宽受限的 MoE 上，n-max 取 2；dense 模型（如 Qwen3.8-27B）才是 3–4。**

### 3.2 `--spec-draft-n-ubatch`：本报告最有价值的发现

官方 `--help` 原文：
> `--spec-draft-n-ubatch N` — physical maximum batch size of the draft context, use a smaller value to spare VRAM (default: 0 - same as --n-ubatch)

MTP 每步只需要 `n-max + 1` 个 token，但草稿上下文的物理批**默认等于主 ubatch**（1024），
多出来的全用来分配计算/图缓冲：

| draft-ub | VRAM | decode | 接受率 |
|---:|---:|---:|---:|
| 默认(=1024) | 15,532 | 55.9 | 0.538 |
| **64** | **14,976** | 56.1 | 0.538 |
| 32 | 14,958 | 56.3 | 0.538 |

⇒ **-556 MiB，速度/接受率一模一样**；32 只再省 18 MiB（已到地板）。
在 816 MiB/层的 MoE 上，这 556 MiB 就是「能不能多放一层」的分水岭；在 dense 模型上则是白送的余量。

> 配套：`--cache-type-k-draft` / `-v-draft` 存在但收益很小（草稿 KV 只有 272 MiB @262K q8_0），
> 本机未启用。

---

## 4. `n-cpu-moe` 墙：为什么「< 27」不可能

| n | 主模型专家显存 | 实测 VRAM | 余量 | 判定 |
|---:|---:|---:|---:|---|
| 34 | 6,096 | 14,974 | 1,337 | ✅ 定稿（视觉请求后余 949） |
| 33 | 6,912 | 15,790 | **521** | ❌ 一张图（+388 图缓存）即撞墙；只省 816 MiB RAM，不换 |
| 32（估） | 7,728 | ~16,598 | −287 | ❌ |
| 27 | 11,904 | ~21,000 | −4.7 GiB | ❌ 要 n≤27 必须同时砍 262K 或关 MTP |

**decode 与 n 的关系≈线性**：n=34→46.1、n=33→47.0（无 MTP 基线差 1.3 t/s/层），
即每多卸载一层 ≈ **-3% 速度**、省 816 MiB 显存。⇒ 卸载量应**贴住显存下限**，不是越保守越好。

---

## 5. 内存：先耗尽的不是显存，是 RAM

| 状态 | 工作集 | 私有提交 | 系统空闲 RAM |
|---|---:|---:|---:|
| 常驻（load-mode none） | 29.5 GiB | 45.8 GiB | **5.8 GiB**（47.4 GiB 机器） |
| 空闲 120 s 后（sleep-idle） | 0.86 GiB | 1.1 GiB | 33.4 GiB |
| 唤醒 + 回复 | — | — | 29.6 s（其中重载 ≈23.6 s） |

- **`--sleep-idle-seconds N`（Router 级）实测有效**：到点卸载子实例（VRAM → 134 MiB），下一条请求自动重载。
  代价只是唤醒延迟；对「一天用几次」的部署是最优解。
- **`--load-mode mmap` 不是等价替换**：工作集压到 11.9 GiB，但 **prefill 897 → 242 t/s（-73%）**，
  decode 基本不变。只在「必须同时开着别的内存大户」时用。

---

## 6. 视觉：能发多大的图，以及为什么会崩

### 6.1 图片 token 公式（先算，别试）

mmproj：`clip` / image_size 768 / patch 16 / **spatial_merge 2** ⇒

```
image_tokens = (W / 32) × (H / 32)
```

| 输入 | 公式 | 实测 | VRAM |
|---|---:|---:|---:|
| 512² | 256 | 247 | 15,304 |
| 1024² | 1,024 | 1,015 | 15,390 |
| 1280² | 1,600 | 1,591 | 15,434 |
| 1536² | 2,304 | 2,295 | 15,484 |
| 1664² | 2,704 | 2,695 | 15,532 |
| 1792² | 3,136 | 3,127 | 15,604 |
| **1920²** | 3,600 | **3,591** | 15,678（余 633） |
| **2048²** | 4,096 | — | ❌ **CUDA OOM**（`cuMemSetAccess` failed，子实例退出） |

**1920² 是不设上限时的天花板**；一张 12 MP 手机照片 ≈ 11,700 token，必死。

### 6.2 修法：`--image-max-tokens` / `--image-min-tokens`

| 设置 | 图片 token | VRAM | 覆盖范围 |
|---|---:|---:|---|
| 不设 | (W/32)×(H/32) | 崩 | ≤ 1920² |
| **1024 / 1024** | **1,015** | 15,280（余 1,031） | **任意分辨率**（实测 6000×6000 = 36 MP 通过） |
| 2048 / 1024 | 2,016 | 15,438（余 873） | 任意分辨率，细节更多 |

- 1024 正是 Qwen-VL 自己的告警阈值（`load_hparams: Qwen-VL models require at minimum 1024 image tokens`），
  低于它会继续告警且接地/小字变糊。
- **下限只影响质量，不影响显存**；显存由上限决定。每 +1,024 token ≈ **-150 MiB** 余量。
- 视觉塔本身的显存 = **1,108 MiB**（权重 860 + 图缓存峰值 248，后者不释放）。

---

## 7. 纯文本变体（同一份权重，省 1,108 MiB）

「同一 GGUF + 不加载 mmproj」= 一个独立的 Router 条目：

| 版本 | n-cpu-moe | VRAM | 余量 | RAM | decode |
|---|---:|---:|---:|---:|---:|
| 视觉版 | 34 | 14,974 | 1,337 | 29.5 GiB | 57.4 t/s |
| **纯文本版** | **33** | **14,682** | 1,629 | **28.7 GiB** | 55–58 t/s |

实现要点（生成器侧）：
1. 变体支持 `no_mmproj: true` ⇒ ini 里**不写** `mmproj =` 行；
2. 变体要能 `drop` 掉只对视觉有意义的键（`image-max-tokens` / `image-min-tokens`）；
3. 显存方程要能扣掉视觉塔（记住含图缓存，不是只有权重）。

---

## 8. DSpark / DFlash / Eagle3：都需要 **sidecar 草稿模型**

`--spec-type` 共 13 种，其中只有 `draft-mtp` 用「主模型自带的预测头」，其余全是外挂草稿：

| 类型 | 依赖 |
|---|---|
| `draft-mtp` | 模型自带 `nextn_predict_layers`（**无额外文件**） |
| `draft-dspark` / `draft-dflash` / `draft-dflash2` / `draft-lilicorr` / `draft-eagle3` | **配套 sidecar 草稿模型**（二进制里 `DFlash requires ctx_tgt and ctx_dft`、`DSpark draft has no confidence head`） |
| `ngram-simple` / `ngram-map-k` / … | 无额外文件，但只对「复读原文」有效 |

实测（同机、无草稿对比）：
- `ngram-simple` 45.1 t/s ≈ 不开投机 46.1（自由文本无命中）
- `draft-mtp,ngram-simple` 57.2 ≈ 仅 MTP 57.4（叠加无增益）

⇒ **没有 sidecar 的模型谈 DSpark 是空谈**；判断依据不是「build 支持 draft-dspark」，而是
「这个模型在本地有没有配套草稿文件」。

---

## 9. 工程经验（这次踩到并修掉的）

1. **「同步完就是新数据」是错觉**：菜单里「更新清单/同步启动器」只写文件，
   内存里的注册表状态`state`不会自动重载 ⇒ 接着进「指南/诊断/调优中心」看到的还是旧模型。
   ⇒ 同步后必须 `load_state()` 重载，并把「调优中心依赖的数据段」（`tuning.sweep` / `tuning.source`）补齐再汇报。
2. **变量名遮蔽内置 UI 函数**：`est, head, ok = vram_verdict(...)` 把模块级 `head()` 覆盖成局部变量，
   下一个 `head("...")` 直接 `UnboundLocalError`。Python 里同名局部赋值 = 整个函数内不可用。
3. **参数表传了「覆盖」而不是「合并后的有效值」**：变体/继承条目只带自己的 3–4 个键，
   拿去算显存会把 ctx 退回默认值 ⇒ 估算 12,140 MiB（真值 14,682）。**任何估算入口都必须先合并 global+base+变体**。
4. **只读旧键 = 看不见新数据**：实测点从 `tuning.measured` 迁到 `tuning.measured_realctx` 后，
   仍读旧键的表格会把 9 个实测点显示成「无记录」。⇒ 统一走一个 `measured_points()` 访问器。
5. **数字快捷键与可变长列表冲突**：参数编辑器把 `7/8/9` 当「重建/清除/采样」的别名，
   而参数列表涨到 12 项后 `7/8/9` 也是合法项号 ⇒ 数字只能表示「第 N 项」，字母才做快捷操作。
6. **「最优档」建议必须带余量门槛**：只看 t/s 会把 n=33（余 521 MiB）推荐成最优；
   加「快 ≥3 t/s 且余量 ≥1 GiB」两个条件后才不会把人送进 OOM。

---

## 10. 复现命令（脱敏）

```bat
REM 1) 单实例：262K + 内置 MTP + 视觉 + 省显存的草稿批
<llama-cpp-dir>\llama-server.exe ^
  -m  <models-dir>\Qwen3.6-35B-A3B-UD-Q8_K_XL\Qwen3.6-35B-A3B-UD-Q8_K_XL.gguf ^
  --mmproj <models-dir>\Qwen3.6-35B-A3B-UD-Q8_K_XL\mmproj-F16.gguf ^
  -c 262144 --n-cpu-moe 34 -ngl 99 ^
  -ctk q8_0 -ctv q8_0 -fa on -t 20 ^
  -b 1024 -ub 1024 --parallel 1 ^
  --load-mode none --fit off ^
  --spec-type draft-mtp --spec-draft-n-max 2 --spec-draft-n-ubatch 64 ^
  --image-max-tokens 1024 --image-min-tokens 1024 ^
  --reasoning-budget 1024 --reasoning-format deepseek ^
  --host 0.0.0.0 --port 8082

REM 2) 纯文本版：去掉 --mmproj，--n-cpu-moe 可降 1 层
REM 3) Router 级：加 --sleep-idle-seconds 900（空闲卸载，唤醒 ~24 s）
```

视觉探针（本报告 §6 的阶梯就是它产出的）：[`../../scripts/vision_probe.py`](../../scripts/vision_probe.py)

---

## 11. 判据速查

| 判据 | 阈值 |
|---|---|
| 显存余量（262K + MTP + 视觉） | ≥ 1,024 MiB；视觉请求后再 ≥ 500 MiB |
| 草稿接受率 | > 0.5（实测 0.63–0.94） |
| draft-n-max（MoE 带宽受限） | 2（dense 才 3–4） |
| draft-n-ubatch | 64（0.5–1× n-max 的数量级即可，测试 32/64 无差别） |
| 图片 token | 显式设上限；`(W/32)×(H/32) ≤ 3,600` 是不设限时的安全线 |
| 空闲内存 | 常驻后系统空闲 RAM < 8 GiB ⇒ 开 sleep-idle 或考虑 mmap（代价 -73% prefill） |
