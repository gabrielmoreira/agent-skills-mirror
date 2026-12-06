# 长会话 OOM 诊断：不是显存，是**主机提交（commit）** ⭐ 2026-12-04

> 现象：Qwen3.6-35B-A3B `UD-Q8_K_XL`（262K ctx / 内置 MTP / 视觉 / `--n-cpu-moe 34`）
> 日常跑了几天没问题，某次长会话收尾后 **1.7 s 内**子实例直接死掉，Router 报
> `exited with status -1073740791`，日志最后一行是
> `CUDA error: out of memory ... ggml_cuda_copy_tensor_n ... cudaStreamSynchronize`。
>
> 结论：**显存一直有富余，炸的是 Windows 提交额度**。llama.cpp 给自己留的
> 主机侧状态预算默认就有 **10.1 GiB**，而机器当时只剩 **~2.2 GiB**。
>
> 本文的判据可以一句话带走：**看到 `ggml_cuda_copy_tensor_n` + `-1073740791`，
> 先查提交余量，别去降 `n-cpu-moe`。**

---

## 1. 结论速览

| 问题 | 答案 |
|---|---|
| 是显存（VRAM）不够吗？ | **不是。** 崩溃配置稳态 VRAM 15,138 MiB（余 1,173），崩溃前 `graph reallocs = 6 / changed size = 0`，没有任何显存回退迹象 |
| 是反复重载泄漏吗？ | **不是。** 4 次唤醒/重载后 warm VRAM 恒为 15,052 MiB，漂移 **0 MiB** |
| 真正的瓶颈 | **Windows 提交上限**：模型常驻吃 ~45 GiB 私有提交，机器上限 67.4 GiB，浏览器等进程再占 ~20 GiB ⇒ **只剩约 2.2 GiB** 给主机侧状态 |
| 触发点 | 长会话（66,169 token）结束后，**下一条任务选槽时要把一份 ~0.9 GiB 的 slot 状态存进/取出 prompt cache**；这一步走 `ggml_cuda_copy_tensor_n`（钉主机页 + 描述符缓冲 + 异步拷贝），**提交不够 ⇒ 拷贝失败 ⇒ 在 `cudaStreamSynchronize` 处报 OOM** |
| llama.cpp 默认预算 | prompt cache **8192 MiB** + 上下文检查点 **32 × 67.8 MiB ≈ 2.12 GiB** ≈ **10.1 GiB**，是可用余量的 **4.6 倍** |
| 为什么用了几天才炸 | 主机侧状态随会话数**累积**（每次 64K 会话 ≈ 862 MiB 状态条目），只有「长会话 + 多轮 + 浏览器常开」同时成立才越线 |
| 修复 | `--cache-ram 1024` + `--ctx-checkpoints 8`（主机侧预算 10.1 → **1.55 GiB**）；实测提交峰值 66.4 → **65.8 GiB**，速度不变、缓存命中仍在 |

---

## 2. 现场时间轴（脱敏）

同一份 `router` 日志里，崩溃前已经发生过 2 次「空闲卸载 / 唤醒重载」：

```
T+  0      router 启动
T+ 76      空闲卸载（--sleep-idle-seconds）
T+ 85      重载 #1（用户请求）
T+187      空闲卸载
T+422      重载 #2（长会话，prompt 处理约 800 t/s）
T+424.32   eval 1,361 tokens @ 50.42 t/s；n_tokens = 66,169
T+424.32   release: stop processing, n_tokens = 66,169, truncated = 0
T+426.15   select: 选中该 slot（n_tokens = 66,169，LRU）
T+426.15   E CUDA error: out of memory
T+426.15   E   in function ggml_cuda_copy_tensor_n at .../batch-copy.cu:204
T+426.15   E   cudaStreamSynchronize(((cudaStream_t)0x2))
T+512      E srv run: instance exited with status -1073740791
```

> 注意 `-1073740791` = `0xC0000409` = **fail-fast abort**（不是普通 CUDA 报错后优雅退出）。
> Router 只把实例标记为退出，**不会自动重拉**，客户端只能拿到连接错误。

---

## 3. 先排除掉的两个可疑项（都靠实测，不靠猜）

### 3.1 「是不是显存满了」

- 崩溃配置的稳态显存：**15,138 MiB / 16,311 MiB（余 1,173）**；
- 崩溃前那个 slot 的 `print_timing` 里 `graph reallocs = 6 / 0 (same size) / (changed size)`
  —— **没有发生任何因显存不足导致的 CUDA graph 回退**；
- 若是显存不足，通常表现为解码阶梯掉速、`failed to allocate` 直接加载失败，
  而不是「任务都完成了，1.7 s 后才炸」。

### 3.2 「是不是每次重载漏一点」

连续 4 次「唤醒 → 加载 → 请求 → 空闲卸载」，warm VRAM 每次都回到 **15,052 MiB**，
漂移 **0 MiB**。⇒ 重载路径没有泄漏，排除了「跑几天慢慢漏光」这种解释。

---

## 4. 真正的瓶颈：提交账本

Windows 的**提交（commit）**= 物理内存 + 页面文件，全机共享；所有
`VirtualAlloc`/`mmap` 私有页、钉住的主机页都从这一个额度里扣。实测账本：

| 项 | 数值 | 来源 |
|---|---|---|
| 物理内存 | 47.37 GiB（48,508 MiB） | `GlobalMemoryStatusEx` |
| 页面文件 | 20 GiB | `Win32_PageFileUsage` |
| **提交上限** | **67.37 GiB** | `ullTotalPageFile` |
| 子实例私有提交 | **44.77 GiB**（45,846 MiB） | `psapi` `PrivateUsage` |
| 其它进程 + 系统 | ~20.4 GiB | 实测总提交 65.16 − 44.77 |
| **留给主机状态的余量** | **≈ 2.2 GiB** | 67.37 − 65.16 |

> 44.77 GiB 的主要来源：`--load-mode none` 把 36.4 GiB 权重**读进私有内存**
> （被 `--n-cpu-moe` 卸载的专家层必须留在 RAM）。这与「显存只剩 1.1 GiB」是同一枚硬币的两面：
> 卸载越多 → 显存越松、**提交越紧**。所以「显存还有富余」和「提交已经见底」完全可以同时成立。

### 4.1 llama.cpp 会主动要多少主机内存

`--cache-ram` 与 `--ctx-checkpoints`（别名 `--swa-checkpoints`）是**主机侧**的上限，
不是显存上限。默认值（`llama-server --help` 自己会打印）：

| 项 | 默认 | 折算 |
|---|---|---|
| `--cache-ram`（prompt cache） | **8192 MiB** | 8.0 GiB |
| `--ctx-checkpoints`（每个 slot） | **32** | 32 × 67.8 MiB = **2.12 GiB** |
| 合计 | | **≈ 10.1 GiB** |

**10.1 GiB 的额度 vs 2.2 GiB 的实际余量** ⇒ 只要会话足够长、条目足够多，越线是必然的。

日志里能直接看到这个账在长：

```
saving prompt with length 64151, total state size = 861.619 MiB (draft: 126.763 MiB)
cache state: 1 prompts, 1064.916 MiB (limits: 8192.000 MiB, 262144 tokens, ...)
saving prompt with length 77,    total state size =  68.711 MiB (draft: 0.152 MiB)
cache state: 2 prompts, 1201.392 MiB
```

---

## 5. 为什么会炸在 `ggml_cuda_copy_tensor_n`

`ggml-cuda/batch-copy.cu` 里的 `get_tensor_n / set_tensor_n` 是**批量导出/导入张量**的实现，
server 侧用它把整个 slot 的 KV/递归状态**整块**搬进搬出：

1. `cudaHostRegister` 把主机缓冲**钉住**（pinned page 计入提交，且不可换出）；
2. 分配 device / host 描述符缓冲；
3. `cudaMemcpyAsync` + `cudaStreamSynchronize` 等完成。

它要的是**主机内存**，所以：
- 提交不够时不会在分配 weight 时失败，而是在**选槽 / 存槽**这种"平时很安静"的时刻失败；
- 报错落在 `cudaStreamSynchronize`（异步拷贝的错误在那里才被检出），
  于是栈顶看起来像是 CUDA 运行时崩了，容易被误读成显存问题。

> 判据：**`ggml_cuda_copy_tensor_n` + `cudaStreamSynchronize` + 退出码 `-1073740791`** ⇒ 查提交。

---

## 6. 为什么「用了几天才炸」

| 场景 | 状态条目 | 结论 |
|---|---|---|
| 短会话（几 K token） | 几十 MiB | 几天都不会越线 —— 与观察一致 |
| 一条 64K 会话 | **861.6 MiB**（草稿 126.8 MiB） | 第二条就 1.7 GiB |
| 默认 32 个检查点 | 2.12 GiB | 与上一条叠加就把 2.2 GiB 余量吃光 |

⇒ 越线不是"某天突然变坏"，而是"**长会话 + 多轮 + 后台进程**同时在场"的概率事件。

---

## 7. 修复与 A/B 实测

只改两个**主机侧**参数（preset 里的 `cache-ram` / `ctx-checkpoints`）：

```ini
cache-ram = 1024          # 8192 -> 1024 MiB
ctx-checkpoints = 8       # 32 -> 8   （别名 --swa-checkpoints）
```

主机侧预算：**8.0 + 2.12 = 10.1 GiB → 1.0 + 0.53 = 1.55 GiB**。

| 配置 | decode | 提交峰值 | 余量 | 第二步是否命中缓存 |
|---|---|---|---|---|
| 默认（`cache-ram 8192`） | 57.58 t/s | **66.43 GiB** | 0.94 GiB | 4 步走完（已贴边） |
| `cache-ram 0 + 检查点 0` | 57.84 t/s | 65.46 GiB | 1.91 GiB | ❌ **丢缓存**：整段重算 64,088 token（841 t/s × 76 s） |
| **定稿 `1024 / 8`** | **57.65 t/s** | **65.79 GiB** | **1.58 GiB** | ✅ `prompt_n = 11` |

**速度没有损失**（差 0.07 t/s，在噪声内），**前缀缓存仍有效**（1024 MiB 刚好装得下一条 861 MiB 的长会话）。

> ⚠️ 别走 `--cache-ram 0` 这个"更省"的极端：提交是更低了，但**丢掉了前缀缓存**，
> 同一前缀的下一步要整段重算 —— 长会话场景下这比 OOM 更难受。

### 7.1 排除的其它解释

| 解释 | 结论 |
|---|---|
| 唤醒/重载泄漏显存 | ❌ 4 次唤醒后 warm VRAM 恒为 15,052 MiB，漂移 0 |
| 显存不够 | ❌ 崩溃配置稳态 15,138 MiB（余 1,173），无 graph 回退 |
| 缓存/检查点本身导致变慢 | ❌ 1024/8 与默认 decode 差 0.07 t/s |

---

## 8. 怎么复现 / 怎么回归

1. **先量账本**（纯只读，随时可跑）：

   ```powershell
   python scripts\commit_probe.py
   ```

   输出：物理 / 页面文件 / 提交上限 / 已用 / 余量 + 各 `llama-server` 私有提交。

2. **判某个配置能不能活**（不启动任何东西）：

   ```powershell
   python scripts\commit_probe.py --budget --cache-ram 8192 --ctx-checkpoints 32
   python scripts\commit_probe.py --budget --cache-ram 1024 --ctx-checkpoints 8
   ```

3. **跑长会话时抓峰值**（另开一个窗口）：

   ```powershell
   python scripts\commit_probe.py --sample 120 --interval 0.5
   ```

4. **回归口径**：同样一条 64K 会话，`--sample` 期间
   - 提交峰值应低于「上限 − 1.5 GiB」；
   - 且第二步请求出现 `prompt_n` 很小（命中缓存），不是整段 `prompt processing`。

---

## 9. 判据表（可直接抄进 runbook）

| 指标 | 判据 | 依据 |
|---|---|---|
| 主机提交余量（模型常驻时） | **≥ 2.5 GiB**；< 1.5 GiB 时任何长会话都可能触发 | 实测 2.2 GiB 余量 + 10.1 GiB 默认预算必然越线 |
| `--cache-ram` | 单条长会话状态 ≈ 0.86 GiB ⇒ **1024 起步**，不要用默认 8192 | A/B 实测 |
| `--ctx-checkpoints` | 单个 ≈ 67.8 MiB ⇒ **8 个 = 0.53 GiB**；默认 32 个 = 2.12 GiB 太大 | 同上 |
| 显存余量 | ≥ 1 GiB（本类配置稳态 1.17 GiB 已是最小可行） | 262K + MTP + 视觉的实测墙 |
| 页面文件 | 20 GiB 是常见默认值；把上限抬到 **32 GiB** 可直接把余量从 1.6 GiB 变成 ~13 GiB | 需重启 |

---

## 10. 工程经验（四条不变量）

| # | 不变量 | 为什么 |
|---|---|---|
| 1 | **显存与提交要分开算**，两条线都要有判据 | 「显存还有富余」与「提交已见底」可以同时成立；只看 `nvidia-smi` 永远看不到这个坑 |
| 2 | **`--n-cpu-moe` 越大，显存越松、提交越紧** | 卸载的专家必须留在私有内存（`--load-mode none`）；调卸载是**在两堵墙之间**移动，不是单向优化 |
| 3 | **默认值要当"别人的机器"来审** | `8192 + 32×68 ≈ 10.1 GiB` 对 32 GiB 内存的机器是合理的，对"45 GiB 模型 + 常开浏览器"的机器是致命的 |
| 4 | **别用 `--cache-ram 0` 换安全** | 它确实更省提交，但会丢掉前缀缓存 ⇒ 长会话每步整段重算，代价远大于收益 |

---

## 11. 残余风险

1. **余量仍是结构性紧张**：模型 44.77 GiB + 系统/浏览器 ~20 GiB 对 67.37 GiB 上限。
   把页面文件从 20 GiB 提到 32 GiB（系统属性 → 高级 → 虚拟内存，**需重启**）
   可把上限抬到 ~79 GiB，余量从 1.6 GiB 到 ~13 GiB。
2. **浏览器是最大变量**：实测开着浏览器时其它进程占 ~20 GiB。跑超长会话前关掉最省。
3. **需要多路长会话并存**时，优先用**纯文本变体**（不加载视觉塔，少 ~1.1 GiB 显存，
   可以让 `n-cpu-moe` 少 1 层、少占一点提交），主机侧同样受这条预算保护。
4. **超过 64K 的单发请求本身就有代价**（prefill 数十秒 + ~0.9 GiB 状态）。
5. 想提高缓存命中可把 `--cache-ram` 提到 1536–2048，但**必须先确认提交余量 ≥ 2.5 GiB**，
   并且别在长会话进行中改。

---

## 12. 一句话记忆

> **`CUDA error: out of memory` 在 `ggml_cuda_copy_tensor_n` 里出现，看的是"提交"不是"显存"；
> `--cache-ram` 和 `--ctx-checkpoints` 是主机内存预算，默认 10.1 GiB，1024/8 就够长会话用。**
