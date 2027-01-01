---
name: llama-cpp-windows-deployment
description: 'llama.cpp Windows 平台多模型部署与优化。涵盖：Router Mode 多模型管理、Gemma 4/Qwen/Phi-4 模型部署、QAT–MTP 推理优化、RTX 5060 Ti 16GB 显存调优、CPU 内存受限场景适配、预编译包快速部署、Preset 差异化配置、WSL2 通路配置、Agent/API 接入、Tool Calling 工具调用测试、纯 CPU 工具调用脚本、BAT 脚本编码修复。Use when: 部署 llama.cpp 服务、配置多模型路由、优化推理性能、排查显存/内存溢出、配置 MTP 投机解码、迁移 Qwen/Gemma 模型、测试模型工具调用、搭建纯 CPU 推理、修复 .bat 闪退/乱码。English: deploying llama.cpp on Windows, configuring Router Mode, optimizing GPU/CPU inference, troubleshooting OOM, setting up MTP speculative decoding, migrating between Gemma 4 and Qwen models, testing tool calling, running CPU-only inference, fixing .bat encoding crashes.'
argument-hint: '描述你的部署场景：硬件配置、目标模型、显存大小、是否使用 Router Mode / MTP'
user-invocable: true
---

# llama.cpp Windows 多模型部署与优化集成技能

> **版本**: v3.18.0 | **基准硬件**: RTX 5060 Ti 16GB + Intel U7 270K / CPU-only (48GB DDR5) | **平台**: Windows 10/11 + WSL2 | **llama.cpp 版本**: b10056 – b13810（实测 v1.1.1-dev / build 13220–13810） | **更新**: 2026-12-31 Qwen4-35B UD3.5 100 t/s 冲刺（b13810）：冠军 n-cpu-moe 32 + MTP n-max 4 + threads 24 = **100.7@8K（单针）/ 92.1@45K / 85.6@190K**；moe-cache 四重死刑；engram 精度 A/B（Q8_0 锁定）；preset→ini 覆盖机制；HDD 直跑模型 IO 假死。前序：2026-12-20 速调中心补齐 **17 个可调项**（Qwen4 engram 三参数 + 5 个普通整数 + 2 个视觉 token + 2 个主机提交预算；`tunable_hint()` 统一提示、`options` 字段、unset 归属、Qwen4 告警与审计）；2026-12-17 完整双语界面（服务端文案经 `lib/msg.js` + `server-en.json` 455 条翻译，`x-llamacpp-lang` 请求语言作用域，切换即时刷新）；发布加固（推理冒烟 URL 校验、下载流错误处理、`--accept-new` 二阶确认、IPv6 主机方括号、非 ASCII 部署路径、参数新鲜度内容哈希）；DSH 0.3.0-rc.3 干净 VM 验收 + npm 三包 0.1.1 发布；README 功能全景刷新（亮点/近期更新/已知边界/界面动图，中英同步）。前序：DSH 插件套件 + 独立 Web UI（向导从零安装/源码构建、载荷部署、参数速调、作业、指标与对比、内置技能注册）；冷启动可用性 + 参数写入并发安全（双哈希 `--param-restore`）；engram "删 shard2" 会打断共用同一主模型的 Auto 档；fit `abort` ≠ 不加载
>
> 📚 **references 导航**：先看 [`./references/INDEX.md`](./references/INDEX.md) —— 目录结构、每份文档的用途，以及**权威代码路径表**（历史文档中的旧路径一律以该表为准）。

## 一、When to Use（触发词）

| 场景 | 触发词 |
|------|--------|
| 多模型路由部署 | "Router Mode", "多模型管理", "单端口多模型" |
| Gemma 4 部署 | "Gemma-4", "QAT", "12B", "26B-A4B", "mmproj" |
| Qwen 系列迁移 | "Qwen3", "Qwen3.6", "30B-A3B", "35B-A3B-MTP" |
| Phi-4 CPU 推理 | "Phi-4-mini", "CPU推理", "9GB内存", "纯CPU" |
| MTP 投机解码 | "MTP", "draft-mtp", "spec-draft", "投机解码", "draft acceptance" |
| 内置 MTP head / 嫁接 | "内置 MTP", "nextn_predict_layers", "head 嫁接", "nextn", "无 MTP 的微调版", "acceptance" |
| MoE 卸载 | "MoE", "n-cpu-moe", "专家卸载", "A3B", "A4B", "专家上 CPU", "显存预算" |
| prefill 提速 | "prefill", "prompt processing", "ubatch", "batch-size", "首字延迟", "长 prompt 慢" |
| 显存优化 | "16GB显存", "显存溢出", "OOM", "KV Cache量化" |
| 并发 / 多路服务 | "并发", "n_parallel", "-np", "同时多个请求", "kv-unified", "统一 KV 池", "slot", "HYPERVISOR_ERROR" → [`references/sessions/20261024-concurrency-np-kv-unified-report.md`](./references/sessions/20261024-concurrency-np-kv-unified-report.md) |
| 参数/配置一致性 | "参数没生效", "启动器不一致", "override", "回归断言", "负向对照" |
| 环境搭建 | "预编译包", "Blackwell", "sm_120", "首次部署" |
| WSL2 连接 | "WSL2", "宿主机访问", "NAT" |
| Agent 对接 | "Hermes", "Claude Code", "Codex CLI", "LangChain" |
| 工具调用 | "工具调用", "tool calling", "function calling", "--tools all", "--jinja" |
| 纯 CPU 推理 | "CPU工具调用", "纯CPU", "CPU-only", "不占GPU", "128K" |
| BAT 脚本 | "脚本闪退", "乱码", "GBK", "UTF-8", "编码" |
| Qwen3.8 部署 | "Qwen3.8", "qwen35", "reasoning_effort", "128K", "长上下文", "长会话" |
| GSQ-RCO 非均匀量化 | "GSQ-RCO", "GSQ", "非均匀量化", "IQ3_S", "全层 GPU", "CPU 卸载断崖" |
| VS Code 模型接入 | "VS Code", "customendpoint", "chat-completions", "ECONNREFUSED", "8084" |
| 视觉 OCR / 整本 PDF | "PDF", "OCR", "GLM-OCR", "扫描件", "图片识别", "413", "100 MiB", "Unable to connect to server", "上下文超限" → [`references/sessions/20261104-glmocr-pdf-100mib-webui-report.md`](./references/sessions/20261104-glmocr-pdf-100mib-webui-report.md) |
| 图片尺寸 / 视觉 OOM | "能发多大的图", "image-max-tokens", "image-min-tokens", "图片 token", "发图就崩", "cuMemSetAccess", "2048", "手机照片", "分辨率" → §3I ｜ [`vision_probe.py`](./scripts/vision_probe.py) |
| 内置 MTP 调参（n-max / 草稿批） | "spec-draft-n-ubatch", "draft-n-ubatch", "草稿批", "n-max 取几", "MTP 不加速", "免费显存", "接受率低" → §3I ｜ §六 |
| decode 提速 / 100 t/s / 长会话衰减 | "decode 慢", "100 t/s", "掉到 60", "越用越慢", "长会话衰减", "驱逐风暴" → §3B ｜ [`sessions/20261231-qwen4-100tps-sprint-report.md`](./references/sessions/20261231-qwen4-100tps-sprint-report.md) |
| engram 精度 A/B / preset 覆盖 | "engram 精度", "Q5 engram", "Q8_0 engram", "preset 覆盖", "ini 被覆盖", "同步启动器" → §3B ｜ guide `qwen4-35b-a3b-tuning.md` §3.7 |
| 纯文本 / 无视觉变体 | "不要视觉", "省显存", "no_mmproj", "文本版", "同一份权重两档", "RAM 太紧" → §3I ｜ [`references/sessions/20261130-qwen36-q8-mtp-vision-report.md`](./references/sessions/20261130-qwen36-q8-mtp-vision-report.md) |
| 空闲卸载 / 内存吃紧 | "sleep-idle-seconds", "内存占满", "空闲卸载", "唤醒慢", "工作集", "提交内存" → §3I ｜ §6C |
| 长会话 OOM / 提交 | "长会话崩了", "跑几小时就崩", "ggml_cuda_copy_tensor_n", "显存还有却 out of memory", "-1073740791", "0xC0000409", "cache-ram", "ctx-checkpoints", "swa-checkpoints", "上下文检查点", "提交上限", "commit", "cudaStreamSynchronize" → §5.8 ｜ [`scripts/commit_probe.py`](./scripts/commit_probe.py) ｜ [`references/sessions/20261204-longctx-oom-commit-report.md`](./references/sessions/20261204-longctx-oom-commit-report.md) |
| 参数界面 / 改 bat | "调优中心", "参数不生效", "改 ini 没用", "Router 级参数", "models-max", "-t 不生效", "改 .bat 乱了", "备份覆盖" → §6C ｜ [`references/sessions/20261201-launcher-tuning-ui-report.md`](./references/sessions/20261201-launcher-tuning-ui-report.md) ｜ [`scripts/router_knobs.py`](./scripts/router_knobs.py) |
| 401 / 鉴权失败 | "401", "unauthorized", "Invalid API Key", "谁在连我", "不知道哪个程序", "鉴权失败", "来源 IP" → §四 Step 4 ｜ [`scripts/auth_diag_proxy.py`](./scripts/auth_diag_proxy.py) |
| API key 轮换 | "换 key", "rotate api key", "api-key.txt", "密钥泄漏", "key 不一致", "旧 key" → §四 Step 4 ｜ [`scripts/rotate_api_key.py`](./scripts/rotate_api_key.py) |
| 版本升级 / 驱动提速 | "1.0.0", "b12xxx", "升级后没变快", "2.2 倍", "moe-cache", "moe-cache-mib", "专家缓存", "余量体检" → [`references/guides/version-upgrade-and-vram-budget.md`](./references/guides/version-upgrade-and-vram-budget.md) ｜ 实测 [`references/sessions/20261115-v1-upgrade-moe-cache-report.md`](./references/sessions/20261115-v1-upgrade-moe-cache-report.md) |

## 二、Prerequisites（前置条件）

### 2.1 硬件要求
| 组件 | 最低配置 | 推荐配置 |
|------|---------|---------|
| GPU | RTX 5060 Ti 8GB | RTX 5060 Ti 16GB |
| 驱动 | NVIDIA ≥ 610.47 | ≥ 610.62 |
| 内存 | 9GB（CPU-only） | 32GB+ |
| CPU | 8 核 | Intel U7 270K（20核） |
| OS | Windows 10 64-bit | Windows 11 24H2 |

### 2.2 软件要求
- `llama.cpp` 预编译包（`llama-b10056+-bin-win-cuda-13.3-x64.zip`，Blackwell sm_120 原生支持）—— 获取/资产选择/解压验证见 [`./references/guides/first-time-setup.md`](./references/guides/first-time-setup.md)
- 模型文件：GGUF 格式（标准 / QAT-UD / MTP）
- NVIDIA 驱动正常，`nvidia-smi` 可运行（GPU 场景）
- PowerShell + CMD（BAT 脚本兼容）

### 2.3 目录规范
```
C:\models\
├─ chat\                          # Router Mode 扫描的对话模型目录
│  ├─ gemma-4-12b-it-Q5_K_M\     # 无 preset.json → 继承全局参数
│  │  └── model.gguf
│  ├─ gemma-4-12B-it-qat-UD-Q4_K_XL\
│  │  ├── model.gguf
│  │  └── mmproj-F16.gguf        # 多模态投影文件
│  ├─ Qwen3.5-2B-Q4_K_M\
│  │  ├── model.gguf
│  │  └── preset.json            # ctx_size: 32768
│  └── Qwen3.6-35B-A3B-MTP-GGUF\
│     ├── model.gguf
│     └── preset.json
├─ embedding\                     # Embedding 模型独立目录
└─ gemma4_mtp\                    # MTP Draft 模型集中存放
   ├── mtp-gemma-4-12b-it-Q8_0.gguf
   └── mtp-gemma-4-26B-A4B-it-Q8_0.gguf
```

## 三、Core Concepts（核心概念）

| 概念 | 说明 |
|------|------|
| **Router Mode** | 单端口多模型动态加载，请求时指定 `model` 参数自动加载对应 GGUF |
| **Preset (preset.json)** | 模型目录下的独立配置，覆盖 Router 全局参数。**优先级：preset.json > 启动脚本全局参数** |
| **MTP (Multi-Token Prediction)** | 投机解码技术，每步预测多个 token。Gemma 4 用外挂 draft 模型；Qwen3.6 用内置 MTP heads |
| **QAT (Quantization-Aware Training)** | 训练时感知量化的模型，对 KV Cache 精度敏感，推荐 `q8_0/q8_0` |
| **UD (Uniform Decomposition)** | 均匀分解量化，在 XL 级别保留更高比特给敏感层 |
| **KV Cache** | 上下文 Key-Value 缓存，是显存/内存占用的主要变量。公式：`≈ 2 × ctx × layers × hidden_dim × precision_bytes` |
| **Blackwell (sm_120)** | RTX 50 系架构，需 CUDA 13.3+ 驱动 ≥ 610.47 |
| **子命令架构** | 新版 llama.cpp 用 `llama <子命令>` 结构，`llama-server` / `llama-cli` / `llama-embed` |
| **Tool Calling 双层机制** | ①客户端 tools API（VS Code/Hermes 用，需 `--jinja`）②服务端内置 agent 工具 `--tools all`（Web UI 用）。**内置功能，无需安装** |
| **Qwen3.6-27B 架构** | 64 层混合架构：48 层 Gated DeltaNet（线性注意力，KV 极小）+ 16 层 Gated Attention。权重是显存大头，KV 占比很小 |
| **BAT 编码** | 中文 Windows cmd 按 GBK(936) 解码 .bat。UTF-8 中文会乱码→语法错误→闪退；`chcp 65001` 与 BOM 均无法修复解析问题 |

## 四、Deployment Workflow（部署工作流）

### Step 0：环境准备（仅首次部署）

> **全新机器才需要**；环境已就绪直接跳到 Step 1。

从零到「能出一句话」的最短路径（完整步骤、资产选择表与六类陷阱见
[`./references/guides/first-time-setup.md`](./references/guides/first-time-setup.md)）：

1. **llama.cpp**：从 <https://github.com/ggml-org/llama.cpp/releases> 取 `llama-b<BUILD>-bin-win-cuda-13.3-x64.zip`（≥ b10056；50 系必须 cuda-13.3）→ 解压进 `<llama-cpp-dir>`（CUDA 运行时 `cudart-*` 包一并解压）→ `llama-server.exe --version` 验证
2. **模型**：HuggingFace / ModelScope 下载 GGUF → 落位 `<models-dir>\<模型目录>\`（分片下载要全）
3. **自检**：`.\scripts\detect.ps1 -llamaDir "<llama-cpp-dir>" -modelsDir "<models-dir>"`
4. **冒烟**：小 ctx 启动 + `/health` = ok + 一次 chat 请求出字 —— 通过后再进入下面正式步骤

### Step 1：环境校验与版本指纹

**每次换 build 或换模型族前必做**，防止参数 silent fail：

```powershell
# PowerShell（llama.cpp 目录下）
.\llama-server.exe --help | Select-String "spec-draft-n-max"
.\llama-server.exe --help | Select-String "spec-type"
.\llama-server.exe --help | Select-String "draft-"
```

| 指纹特征 | 含义 | 后续操作 |
|---------|------|---------|
| `--spec-draft-n-max` + `draft-mtp` 存在 | b10056 标准版，用 `--spec-*` 命名 | 按本技能 MTP 参数 |
| `--draft-model` / `--draft-mtp-n` 出现 | build 已迁移到 `--draft-*` 命名 | 切换 MTP 参数命名 |
| `--spec-draft-buffer` 不存在 | b10056 已摘除，正常 | 不要写此参数 |
| 模型名含 `MTP` 后缀 | 内置 MTP heads（Qwen3.6 系） | **不需要** `--model-draft` |

### Step 2：选择部署模式

#### 模式 A：Router Mode（多模型热切换）⭐ 推荐

```bat
@echo off
chcp 65001 >nul
title llama.cpp Router - RTX 5060 Ti
cd /d C:\llama.cpp

llama-server.exe ^
  --models-dir C:\models\chat ^
  --host 0.0.0.0 ^
  --port 8080 ^
  -fa on ^
  -c 8192 ^           :: 全局默认，保护 12B+ 模型
  -np 1 ^
  -t 16 ^
  --cache-type-k q8_0 ^
  --cache-type-v q8_0 ^
  --metrics ^
  --timeout 600

pause
```

**关键规则**：
- 不要在 Router 全局参数中设置 `-ngl` / `-t` 等硬件参数→在单个模型 `preset.json` 中定义
- 小模型（≤3B）通过 `preset.json` 覆盖 `ctx_size` 释放长文本潜力
- 大模型（≥12B）不设 `preset.json`→自动继承全局 `-c 8192` 保显存

#### Preset 模板（放入模型目录）

**小模型（0.8B–3B）长文本配置**：`C:\models\chat\<model-dir>\preset.json`
```json
{
    "ctx_size": 32768,
    "n_gpu_layers": 99,
    "n_threads": 16,
    "flash_attn": true
}
```

**大模型（≥12B）无需创建 preset.json**，继承全局参数。

> 📎 **Router Mode 参考脚本**：[`./references/assets/router-mode-preset.bat`](./references/assets/router-mode-preset.bat)（`--models-preset` 版，最贴合 preset 优先级设计）、[`./references/assets/router-mode-simple.bat`](./references/assets/router-mode-simple.bat)（`--models-dir` 简单版）。两者均为 ASCII 通用模板，改顶部 `LLAMA_DIR`/`MODELS_DIR`/`PORT` 即可。

#### 模式 B：单模型实例（专用端口）

适用于需要独占 GPU 资源的高负载场景，每个模型开独立端口。

### Step 3：模型族专项配置

#### 3A：Gemma 4 系列（含 QAT + MTP）

**硬件匹配矩阵（RTX 5060 Ti 16GB）**

| 模型 | GGUF 类型 | 权重 VRAM | 推荐 ctx | MTP 可行性 | 备注 |
|------|----------|----------|---------|-----------|------|
| 12B Q5_K_M | 标准 | ~8.5 GB | 64K ✅ | 32K ✅ | 日常首选 |
| 12B UD-Q8_K_XL | UD imatrix | ~13 GB | 64K ✅ | ❌ 16GB 扛不住 | 高质量基线 |
| 12B qat-UD-Q4_K_XL | QAT+UD | ~6.7 GB | 128K ✅ | ❌ arch 不对齐 | 多模态 + mmproj |
| 26B-A4B qat-UD-Q4_K_XL | MoE A4B | ~10.5 GB | 128K ✅（官方甜点，SWA 小 KV） | 需专用 A4B draft（官方 Q8_0） | 16GB 下优先 `--fit on` |

**核心参数（所有 Gemma 4 共用）**：
```bat
-ngl 99 -fa on -np 1 -t 10 --batch-size 1024
--cache-type-k q8_0 --cache-type-v q8_0  :: QAT 对 KV 精度敏感，不要降 q4
--no-mmap --host 0.0.0.0
```

**MTP 专有参数（Gemma 4 外挂 draft）**：
```bat
--model-draft <path_to_mtp_draft.gguf>
--spec-type draft-mtp
--spec-draft-n-max 2-3    :: 5060Ti 保守给 2-3，Unsloth 官方给 4
--gpu-layers-draft 60     :: Q5 主模型时给 60，Q8 时给 50
```

> ⚠️ **QAT-UD 与 MTP 不推荐同开**：QAT-UD 是多模态主（带 mmproj），MTP draft 是纯文本 arch，b10056 会因 arch 不对齐 silent skip。QAT-UD 走裸跑 + `--mmproj`。
> 参考脚本 `gemma4-menu-scripts.bat` 菜单 7/9 保留 QAT+MTP 组合仅作实验入口（菜单已标注 `[!] QAT+MTP 不推荐`），正常使用请选 QAT 裸跑项（5/6）或非 QAT 的 MTP 项（1/2）。

**26B-A4B MoE 特殊处理（2026-08-16 更新）**：
- ⭐ **优先用 `--fit on --fit-ctx <ctx>` 让 llama.cpp 自动分层**（本 build fit 默认 on，但 `-ngl` 被显式设置时会 abort）。实测：16GB 下 51K 上下文从硬编码 ngl 的 10.6 t/s 提升到 72-93 t/s（~7 倍），根因是显存临界导致 CUDA graph 回退（详见 `references/sessions/20260816-session-experience.md`）
- 手工 `-ngld`（40-50）作为 fit 不可用时的后备方案
- MTP draft 必须用 **A4B 专用** GGUF（不可复用 12B draft），且只认官方 Q8_0（第三方 Q4_0 在 server 加载路径必崩）
- Context：**128K 是官方甜点**（ctx_train=262144、MRCR 128K=44.1%）；SWA 使 KV 随 ctx 增长极小（128K 仅 ~1.0GB）

#### 3B：Qwen 系列迁移

**三档路线速查**：

| 模型 | MTP 方式 | 参数形态 |
|------|---------|---------|
| Qwen3-30B-A3B | 无（可外挂小 draft） | `--spec-type draft` + `--model-draft` |
| Qwen3.6-35B-A3B-MTP | 内置 heads | `--spec-type draft-mtp`，**无** `--model-draft` |
| Qwen3.5-2B/0.8B | 无 | 裸跑，通过 preset.json 扩 ctx |

> ⚠️ 拿 30B-A3B 硬开 `draft-mtp` 会报 `model does not support MTP`；拿 35B-A3B-MTP 还写 `--model-draft` 会多占显存。

**采样参数（区别于 Gemma 4 的默认值）**：
```bat
--temp 0.7 --top-p 0.8 --top-k 20 --repeat-penalty 1.05
--chat-template-kwargs "{\"enable_thinking\":false}"
```

**Qwen3.6-35B-A3B-MTP 脚本要点**：
- **删除** `--model-draft`、`--gpu-layers-draft`
- `--spec-draft-n-max 3`（5060Ti 16GB 推荐，可试 4）
- context 上限取决于量化档：Q4_K 档按 32K 起步稳妥；**UD-Q8_K_XL 在 16GB 上用 `n-cpu-moe 34` + q8_0 KV 实测可开到 262K**（见 §3I），不要把 32K 当成这一族的天花板

**Qwen4-35B-A3B（qwen4exp，2026-12-05 实测，完整档案见
[`qwen4-35b-a3b-tuning.md`](./references/guides/qwen4-35b-a3b-tuning.md)）**：

- **engram 不是普通分片**：`-00002-of-00002.gguf` 只有 `per_layer_token_embd.weight`
  （10.73 GiB IQ4_NL）。只传 shard 1，并加
  `--load-mode mmap --lazy-mode on -ot per_layer_token_embd=CPU`。
  **换 engram 精度用 `--ple`**（= `--shard`）：把 `engram-<quant>.gguf_file` 放在模型目录**之外**，
  给**每一个**引用同一主模型的 preset 条目都加 `ple = <路径>`。
  ⚠️ **不要先删 `-00002-of-00002.gguf`** —— Qwen4 的 Auto 档与 Tuned 档共用主模型，
  只有 Tuned 档配了 `-ot`；先删分片会让没写 `ple` 的 Auto 档拿不到 engram。顺序是
  **保留分片 → 各条目补 `ple` → 逐条验证 → 再决定清理**。
  校验：`per_layer_token_embd ... lazy read enabled` + `/health` 200。
  **已验证的是通路**（现有 IQ4 分片作外部 `--ple`、Router 渲染成 `--shard`）；
  Q5_1/Q8_0 的 `engram-*.gguf_file` **未在本机端到端跑过**，换表后要自己测短问答 + 长检索。
  精度性价比：Q8_0（21.76 GB，mean KLD −6%）> Q5_1（15.36 GB，−4.5%）；BF16 相对 Q8_0 无收益。
- **`-b`/`-ub` 要一起理解**：`n_ubatch` 超出 `n_batch` 会被**静默压回**（规则成立，只调 `-ub` 无效）。
  但本条 A/B 是 `1024/512` → `1024/1024`，**没有触发 clamp**；收益来自 ubatch 变大后
  每个 ubatch 摊销的 CPU 专家搬运更少：262K/n34/MTP2 上 prefill 672 → **967 t/s**、
  decode 68.1 → 72.6（+540 MiB 显存）；2048/2048 反而 decode −11% 且显存只剩 1.1 GB。
  **这是本模型最大的免费 prefill 杠杆。**
- **再想提 prefill 只能切 `--load-mode none`/`dio`**：967 → **1525/1550 t/s**（+58%），
  但提交 33 → **49.8 GiB**。47 GiB 物理内存的机器默认仍用 `mmap`，整机专用时再切。
- **MTP 内嵌**：`blk.40.nextn.*`，`--spec-type draft-mtp`，**没有** `-md` 草稿文件。
- **`parallel 1` 是硬约束**：`draft-mtp` n-max≥2 + `parallel≥2` 会 CUDA illegal memory access
  （上游 #33673）；n-max 2 在本机比 1 快 16%。**n-max 深度（12-31 b13810 新判词）**：mtp3 +7.2%@45K（85.3 vs n34+mtp2 79.6），**mtp4 再 +5%（92.1）且 190K +12.2**（85.6 vs n34+mtp3 73.4；S5 n32+mtp3@190K 未测，归因为 n32×mtp4 组合）。12-05「n-max 3 与 2 打平（接受率 0.42）」是 16.5K 短上下文工况，被推翻。**MoE 内嵌 MTP 取 4**。
- **n-cpu-moe 用 32（12-31 冠军）**：n32+mtp3 = 87.7 > n34+mtp3 = 85.3，n31+mtp3 = 84.9 < n32（41 层专家字节非均匀，甜点别外推）。262K 下 n32=14,058 MiB（余 1,993）；n34=12,932 MiB（余 3,119，**视觉 OOM 回退线**——n32 只留 ~1.9 GiB，图片请求撞墙就回 34）。12-05 旧判词 n34（12,916/余 3.4GB）是"视觉安全优先"工作点。
  `-ngl 99` 仍要写（与 n-cpu-moe 并存），但 Auto 档不能写 ngl，否则 `--fit` 不跑。
- **Auto 档不能带 `-ot`**：`-ot per_layer_token_embd=CPU` 与 `--fit` 互斥（FND-066），
  实测会把 23GB 权重全塞进 16GB 卡（VRAM 16,016 / 余 295 / **5.3 t/s**）；去掉后
  VRAM 14,202 / 余 2.1GB / **46.7 t/s**。`-ot` 只用于已经测过 n-cpu-moe 的 Tuned 档。
  另外：带 `-ot`/`n-cpu-moe` 时 fit 只做投影。投影越线会打印
  `failed to fit params ... tensor_buft_overrides already set by user, abort`，
  但**这个 abort 只表示 fit 放弃调整，不等于服务起不来**（实测同一日志里 abort 之后模型照样
  `model loaded` 并完成推理）。它最终能不能跑取决于**你写的显式参数**放不放得下，
  所以安全性来自 n-cpu-moe 阶梯预算，`--fit-ctx` 只是"fit 允许缩到的最小 ctx"，不是显存保险。
- **采样**：thinking `1.0/0.95/20/min_p 0`；non-thinking `0.7/0.80/20/presence 1.5`；
  `--reasoning-format deepseek --reasoning-effort high`。
- **视觉**：`--image-min-tokens 1024 --image-max-tokens 1024`；升级后先跑一张图
  （旧 build 有 #30307：qwen4exp + MTP + mmproj 图像 abort）。
- **12-31 冠军（b13810，45K/190K 同语料探针）**：262K / ncmoe**32** / MTP**4** / threads 24 → **decode 100.71@8K（单针）/ 92.1@45K / 85.63@190K**，prefill 1,247@45K，VRAM **14,058 MiB（余 1,993）**，提交 ~28.6 GiB；LoRA scale 1 常驻。
- **12-05 历史锚点（b12977，16.5K prompt）**：ncmoe34 / MTP2 → decode 72.6 / prefill 967，VRAM 13.7 GB、提交 33 GiB。专家卸载 34→26 层只从 72.6 到 84.6（n26 是 12-05 上限），`-t 8` 更慢；threads 20→24 零增益（12-31）。瓶颈是 CPU 侧专家内存带宽 + 反量化 ALU。同 build 的 **RTX 5090 32GB** 在 44K prompt
  也只有 decode 62.8。
- **moe-cache 四重死刑（12-31）**：1536 MiB = **-49%**、512 MiB = **-58%**（UD3.5），加 12-05 的 2000=-42%、11-15 的 256-1024=-31~-41% —— 四次独立实测全负，`moe-cache-fit` 不必再试。Unsloth 给的"16GB ≈ 127 t/s"本机未复现、条件未公开；网上 130–160 t/s 的
  截图来自 **Strata + 另一规模的模型**（专家集约 72 GiB、需 32GB 卡），**不能当 Qwen4-35B 的对照**。
- **engram 精度 A/B（12-31，Q5 对照实测）**：**Q8_0 锁定**（反量化≈免费，越大越快，直到页缓存装不下——20.27 GB < free_phys 24-26 GiB 甜点）；Q5_K_XL engram = 60.8@45K（**-29%**，反量化算力 bound）/ 73.7@190K 中性；Q5 全家桶 = **19.0@45K** 反量化地狱。190K 时 KV 注意力带宽接管，engram 量化无差别。见指南 §3.7。
- **长会话衰减（「掉到 60」根因，12-31）**：上下文增长（45K→100K -13%）+ 缓存驱逐风暴（3.4 GiB prompt-cache 条目挤爆 cache-ram 4096，wall 400-500s）+ MTP 长上下文失效（mtp3 190K 零增益，mtp4 击穿）。冠军 190K 85.6 vs 用户观察 ~60 = **+43%**。见指南 §3.8。
  结论只能写到"本工作点实测值"，换工况必须重测。全上下文稳 100 需换硬件（24 GB+ 显存让 engram 上卡）。
- **换量化（Q4→Q5/Q6/Q8）先算三条硬约束**：本机只有 C:/D: 是 NVMe（E:/F: 机械盘，engram 不能放）；
  内存要装得下"权重 + engram 缓存"；MTP 头随量化长大（0.59→0.71→0.92→1.72 GB）且常驻显存。
  用 `n-cpu-moe` 阶梯推：每层 **562 MiB**、吞吐 ≈ `1/(CPU层数×每层专家字节)`。
  ⚠️ **除 Q4 外的速度/质量数字都是外推估算，本机只实测过 Q4**（"误差 4%"只是同量化内部 34→40 的校验）。
  就上游基准表而言，Q5_K_S 是性价比最好的一步（+3% 专家字节）；Q6/Q8 先被内存和盘挡住；
  想快应往下换 Q3_K_XL。**换任何量化都必须在新档上重扫 `n-cpu-moe` 并实测**，不要把估算当承诺。

#### 3C：Phi-4-mini CPU 推理（9GB 内存受限场景）

```bat
@echo off
chcp 65001 >nul
title Phi-4-mini (CPU - 9GB Safe Mode)
cd /d C:\llama.cpp

set "MODEL_DIR=C:\models\chat\Phi-4-mini-instruct-Q4_K_M"
set "CTX_SIZE=32768"       :: 从 32K 起测，稳定后试 48K/64K
set "BATCH_SIZE=256"
set "THREADS=16"

llama-server.exe ^
  --model "%MODEL_DIR%\Phi-4-mini-instruct-Q4_K_M.gguf" ^
  --ctx-size %CTX_SIZE% ^
  --batch-size %BATCH_SIZE% ^
  --threads %THREADS% ^
  --cache-type-k q4_0 ^     :: CPU 场景降 KV 精度保内存
  --host 0.0.0.0 ^
  --port 8083 ^
  --cors-origins localhost ^
  --no-mmap ^
  --no-metrics

pause
```

**CPU 优化黄金法则**：
- KV Cache 必须量化（`q4_0` 或 `q2_k`），否则 64K = 12.8GB 超 9GB 内存
- `--batch-size 256`，降低瞬时内存峰值
- 支持 `--no-metrics` 节省少量内存
- 不支持参数：`--memory-limit`、`--max-batch-size`、`--numa`

> ⚠️ **BAT 注释提示**：行末 `::` 注释在 `if() (...)` 括号块内可能导致解析错误，如需在括号块内注释请改用 `REM` 语句。

> 📎 **完整脚本参考**：[`./references/assets/gemma4-menu-scripts.bat`](./references/assets/gemma4-menu-scripts.bat)（Gemma 4 10 选项菜单）、[`./references/assets/qwen-scripts.bat`](./references/assets/qwen-scripts.bat)（Qwen 三档部署脚本）、[`./references/assets/preset-templates.json`](./references/assets/preset-templates.json)（各场景 Preset 模板集合）、[`./references/sessions/20260803-session-experience.md`](./references/sessions/20260803-session-experience.md)（全量实测数据与经验沉淀）

#### 3D：Qwen3.6-27B 稠密模型专项（64K + 高 ngl 提速）⭐ 2026-08-03 实测

**架构关键**：Qwen3.6-27B 实际是 **64 层**（48 层 Gated DeltaNet 线性注意力 + 16 层 Gated Attention）。KV 缓存极小（64K q8_0 仅 ~0.5GB），**权重才是显存大头**。

**核心结论**：128K 配置在 16GB 显存下**必 OOM**；改 **64K + 更高 ngl** 反而更快：

| 模型 | 旧配置 | 新配置 | 实测 tg | MTP 接受率 |
|------|--------|--------|---------|-----------|
| HauhauCS IQ4XS（裸跑） | ngl40/128K | **ngl52/64K** | **14.3 t/s** (+37%) | - |
| MTP Q4_K_S | ngl40/128K | **ngl48/64K** + MTP | **15.5 t/s** (+24%) | 98.5% |
| MTP IQ4XS | ngl40/128K | **ngl48/64K** + MTP | **16.9 t/s** (+25%) | 94.6% |
| UD-Q4_K_XL（裸跑） | ngl40/128K | **ngl48/64K** | 10.9 t/s | - |

**要点**：
- ngl40 时 24 层在 CPU → 提升到 ngl48-52 后仅 12 层在 CPU，速度显著提升
- 统一参数：`-c 65536 --cache-type-k/v q8_0 -t 12 --batch-size 256`
- 27B MTP 实测健康度：`draft acceptance = 0.921` / `graphs reused = 15` / `mean len = 2.59` ✅
- 对比：**Gemma 4 26B-A4B 是 MoE**（128 专家/8 活跃/4B active），解码每 token 只算 4B → 天然快 3-4 倍（55+ t/s），无需此优化

#### 3E：纯 CPU 工具调用脚本（12B 以下，不占 GPU）

菜单式一键脚本 `start-CPU-Toolcall-Launcher.bat`（端口 8086，脚本顶部 `PORT` 变量可改；[参考脚本](./references/assets/start-CPU-Toolcall-Launcher.bat)），全部 `-ngl 0`、128K 上下文：

| 模型 | KV | 实测 tg | 内存 | 工具调用 |
|------|----|---------|------|---------|
| Qwen3.5-2B (+mmproj) | q4_0 | **57.1 t/s** | ~4GB | ✅ |
| Phi-4-mini | q4_0 | 38.3 t/s | 7.4GB | ❌ 不支持 |
| gemma-4-E4B (+mmproj) | q8_0 | 29.8 t/s | ~6GB | ✅ |
| gemma-4-12B-QAT (+mmproj) | q8_0 | 13.0 t/s | ~6GB | ✅ |
| Qwen3.5-4B-UD (+mmproj) | q8_0 | 13.46 t/s | ~7GB | ✅ |
| QwenPaw-Flash-9B-heretic-MTP | q8_0 | 27.3 t/s（CPU 上 MTP +74%） | ~2GB KV | ✅ |
| QwenPaw-Flash-9B | q8_0 | 15.7 t/s | ~2GB KV | ✅ |
| LFM2.5-8B-A1B-UD (MoE) | q8_0 | 44.1 t/s（同档最快） | ~0.8GB KV | ✅ |

**CPU 参数要点**：
- `-ngl 0` 强制不占 GPU（可用 `nvidia-smi` 验证无 llama 进程）
- `--cache-type-k/v q4_0`（fast 档）或 `q8_0`（quality 档）
- `-t <物理核数>`、`--batch-size 256` 降低内存峰值
- 菜单标题直接标注实测速度（`[57 t/s]`）与能力（`[!] NO tool calls`），便于用户选型

**新增模型已知问题（2026-08-16）**：
- ⚠️ **LFM2.5 工具调用**：llama.cpp issue #26658——工具参数含引号/转义可能解析失败（规避：要求双引号无转义）
- ⚠️ **llama-cli 单次测试必须加 `-st`（--single-turn）**：`-no-cnv` 在 b10158 仍进交互模式等 stdin，用管道/`Select-Object` 时看似卡死（实为等输入），勿误判为 hang
- ✅ **MTP 在 CPU 上实测生效**：QwenPaw-heretic-MTP 27.3 vs 非 MTP 15.7 t/s（+74%），`draft acceptance = 0.725`；内置 MTP head 模型**不要**传 `--model-draft`
- 完整实测见 [`./references/sessions/20260816-session-experience.md`](./references/sessions/20260816-session-experience.md)

#### 3F：Qwen3.8-27B 专项（qwen35 架构 + 长会话 + 128K）⭐ 2026-08-29 实测

**模型特性（GGUF 元数据实测）**：
- arch=`qwen35`、**65 层**（blk.64 为 MTP/nextn 专用）、KV head 4×256、ctx_train=262144、**内置 MTP**（`nextn_predict_layers=1`，**勿传 `--model-draft`**）
- **SWA 混合注意力**：`full_attention_interval=4`（每 4 层 1 层全注意力，其余滑动窗口 4096）→ KV 增长慢：**64K q8_0≈2.85GB / 128K≈5.28GB**
- 官方采样：thinking `temp 1.0/top-p 0.95/top-k 20/min-p 0.0/presence 0.0/repeat 1.0`；non-thinking `temp 0.7/top-p 0.80/top-k 20/presence 1.5`
- `reasoning_effort` 经 `--chat-template-kwargs "{\"reasoning_effort\":\"medium\"}"` 传递（cmd 已验证）

**16GB 部署速度矩阵（实测）**：

| 配置 | 上下文 | tg t/s |
|------|--------|--------|
| Q3_K_XL (13.15GB) | 64K fit | 22.0 |
| IQ3_S (12.04GB) | 64K fit | 27.5–28.7 |
| Q3_K_XL | 128K fit | 12.6 |
| IQ3_S | 128K fit | 16.0 |
| IQ3_S | 128K `-ngl 56` | 16.9 |
| IQ3_S | 128K `-ngl 58` + `--batch-size 512` | **18.8** |

**128K 提速方法论（关键）**：fit 在 128K 下偏保守；**手工 `-ngl` 扫描可显著超过 fit**（IQ3_S：fit 16.0 → ngl58+batch512 18.8，+17.5%）。ngl 过高会使显存打满（<200MB 余量）触发 CUDA graph 回退反而降速（ngl60=15.7）。流程：fit 基线 → `-ngl` 递减试探 → 取**显存余量 ≥400MB** 的最快档。

**长会话稳定参数（实测 45K 上下文 5 轮零降速）**：`--reasoning-budget 8192` + `--reasoning-format deepseek`（防无限思考，Gemma 经验复用）+ `--reasoning-preserve` + `--metrics`；KV 保持 q8_0 不降精度；`--cache-reuse` **不支持**（当前 context 自动禁用，勿加）。

#### 3G：Qwen3.8-27B GSQ-RCO 专项（非均匀量化 + 内置 MTP，141K 全层）⭐ 2026-10-12 实测

**模型**：ISTA-DASLab `Qwen3.8-27B-GSQ-RCO-GGUF` 的 `IQ3_S-mtp` 构建（11.28 GiB + mmproj 0.87 GiB；qwen35 / GQA 24:4、65 层含 MTP 头、ctx_train 262K；官方解码质量任务均分 ≈99.8%，与 BF16 同级）。**GSQ-RCO = 逐张量非均匀量化**（本文件混排 12 种类型），"IQ3_S" 只是预算标签。

**16GB 卡定档（唯一可行全速档）**：`-ngl 64` 全层 + KV **q4_0** + 内置 MTP（n-max 3）+ b/u 256 + ctx 141312：

- 45K 长 prompt：**decode 28.10 t/s（MTP +31.5%）/ prefill 690 t/s**，余量 555 MiB
- 视觉档 = 同配置去 MTP + `--mmproj`：20.66 t/s，余量 1,009 MiB —— **mmproj 与 MTP 不可叠加**（+888 / +1,536 MiB）
- ⛔ **dense + MTP 任何 CPU 卸载都是断崖**（3 层整层 CPU → -48%；`--n-cpu-ffn 8` → -30%），与 MoE 经验相反 —— 余量不足时**换 KV / 降 ctx，不卸层**
- 单发 prompt ≤90K（135K 单发 >10min 未完成 prefill 且无报错）；**会话累计 KV 到 138K 无限制**（90K 检索 acc=1.0 / reprefill=0）
- ⚠️ #30302（同款配置 Windows+CUDA 开 draft-mtp 首推理蓝屏）：**先 `--smoke` 再放大**；#30357 长 agent 多轮需盯日志 `forcing full prompt re-processing`

📎 完整档案（KV 阶梯 / batch 对比 / 显存方程 / 采样参数）：[`./references/guides/qwen38-gsqrco-27b-tuning.md`](./references/guides/qwen38-gsqrco-27b-tuning.md) ｜ 原始数据：[`_q6_results.json`](./references/sessions/_q6_results.json)＋[`_q6_metadata.json`](./references/sessions/_q6_metadata.json) ｜ 探针集：[`./scripts/q6-tuning/README.md`](./scripts/q6-tuning/README.md)

#### 3H：视觉 OCR（GLM-OCR 系）与整本 PDF ⭐ 2026-11-04 实测

**核心事实：WebUI 的「上传 PDF」不是分页阅读，而是一次性全量。** b11960 的前端实现是
`pdf.js` 逐页 `canvas` 渲染（`scale = 1.5`）→ `toDataURL('image/png')` → **所有页塞进同一条 chat 请求**
（无页范围、无分批），并且还会额外带一份 PDF 本体 base64。

**两堵墙（实测，非估算）**：

| 墙 | 数值 | 表现 |
|---|---|---|
| 请求体上限 | **100 MiB（编译期常量，无 CLI 开关）** | 99 MiB → 200；100 MiB → **413 空 body，0.1 s**；router 与子实例都一样 |
| 上下文 | 每页 ≈ **1.3K prompt tokens**（832×1200 扫描页 @scale1.5） | 16K ctx 只能 12 页；14 页 → `400 exceed_context_size_error` |

⇒ 一本 **561 页**扫描书 = **~215 MiB / ~730K tokens**，两个上限各超 2 倍与 45 倍，**WebUI 永远跑不通**。

**⚠️ 报错文案会误导**：超大 body 时服务端按 `Content-Length` **提前拒绝并关连接**，浏览器还在上传 →
`fetch` 抛 `TypeError` → WebUI 显示 **"Unable to connect to server - please check if the server is running"**。
**这句文案只在传输层失败时出现**（HTTP 4xx/5xx 会显示别的），所以「连不上」≠ 服务挂了 —— 先看 `/health`。

**正确做法（按推荐度）**：

1. **逐页脚本**（唯一能处理整本）：[`./scripts/ocr_pdf.py`](./scripts/ocr_pdf.py) ——
   pymupdf 渲染 → 每页一次 `/v1/chat/completions` → `NNNN.txt` + 合并 md；断点续跑、
   `413/400` 自适应、自动探测模型与 `n_ctx`。实测 **≈1.4 s/页**（0.9B 模型），561 页约 12–15 分钟。
   ⚠️ **`--batch > 1` 不可靠**：模型不输出页分隔符且会漏页（实测 20 页一批只回 316 token）⇒ 默认 1。
2. **抬 ctx 换批大小**（可选）：16K → 64K 显存 **+1.1 GB**，每批 12 页 → ~45 页；仍解决不了整本。
3. **包成 MCP 工具给 agent 用**：`ocr_pdf_submit / status / read / health`。
   agent 应该**调工具**，而不是把 PDF 塞进模型上下文。两个实现坑：stdio 必须显式
   `reconfigure(encoding="utf-8")`（Windows 默认 cp936）；进度采集必须开线程
   （`for line in proc.stdout` 会阻塞到 EOF）。

**GLM-OCR 模型侧参数（本机实测）**：`glm4` 架构、0.9B、17 层、`context_length = 131072`、
自带 `nextn_predict_layers=1`；mmproj `clip.vision.image_size=336 / patch=14 / projector=glm4v`；
KV q4_0 约 **21.8 KiB/token**（16K→0.36 GB，64K→1.4 GB，131K→2.8 GB）。
采样 `temp 0.7 / top-p 0.95 / top-k 20`，提示词 `Text Recognition:` 即可。
**它是 image-to-text 专用模型，没有工具调用能力，不要注册成 agent 的主模型。**

📎 完整证据链（前端反查 / 体积测算 / 复现命令）→ [`references/sessions/20261104-glmocr-pdf-100mib-webui-report.md`](./references/sessions/20261104-glmocr-pdf-100mib-webui-report.md)

#### 3I：Qwen3.6-35B-A3B **UD-Q8_K_XL** 专项（262K + 内置 MTP + 视觉）⭐ 2026-11-30 实测

**适用**：同族 MoE（`qwen35moe`）、**带 nextn 头**、要「长上下文 + 视觉 + 投机解码」同时成立。

**模型事实（GGUF 直读）**：41 层（40 主层 + `blk.40` MTP）、256 选 8、2 KV head × 256、
`full_attention_interval=4`（KV ≈ **13.24 KiB/token @q8_0**）、非专家权重是 **BF16**（比 Q6 肥）。
**每层专家字节非均匀**：37 层 816 MiB、`blk.34/38` 各 1,056、**`blk.39` 1,536**、MTP 头 816（`--n-cpu-moe` 不覆盖它）。
⇒ 估算必须用**尾部累积曲线**，用「层数 × 均值」会错 1 GiB 以上。

**显存方程（三点标定，误差 ≈0）**：

```
VRAM_MiB ≈ 6689 + 13.24×(ctx/1024)×kv_scale + (40−n)×816
            固定项含 视觉塔 860 + MTP 头 856 + 草稿 KV 272 + 计算/图 1090
            纯文本变体（不加载 mmproj）：固定项 −1,108（塔 + 图缓存）
```

**定稿参数（16GB，RTX 5060 Ti）**：

| 参数 | 值 | 依据 |
|---|---|---|
| `-c` | 262144 | 模型训练上限 |
| `--n-cpu-moe` | **34** | 实测 14,974 MiB（余 1,337）；**33 只剩 521 ⇒ 一张图就 OOM**；`≤27` 需 11.9 GiB 专家显存，数学上不可能 |
| `-ctk/-ctv` | q8_0 / q8_0 | 262K 长文质量优先；换 q4_0 只省 0.9 GiB |
| `-b/-ub` | 1024 / 1024 | **551 → 944 t/s 不是单变量对照**：551 来自「64K ctx + 512/512 + 无 MTP」，944 来自「262K + 1024/1024 + **无 MTP**」；同 262K 下加 MTP2 是 897。**别上 2048**（`ub×ctx` 撞第三方 5.4e8 崩溃边界） |
| `--spec-type` | `draft-mtp` | 内置头；**不传 `--model-draft`** |
| `--spec-draft-n-max` | **2**（Qwen3.6 Q8_K_XL 工作点；**Qwen4 UD3.5 取 4**，见 §3B/§六） | 曲线 1→53.1 / **2→57.4** / 3→56.1 / 4→55.4（Qwen3.6 8K 短 ctx）。**MoE 带宽受限时 n-max 2 最优**（每多验一个草稿 token 就多一次 CPU 专家前向）；12-31 Qwen4 b13810 @45K/190K 推翻：mtp3 +7.2% / mtp4 再 +5% 且 190K +12.2 |
| **`--spec-draft-n-ubatch`** | **64** | **本卡唯一「免费显存」**：默认(=主 ubatch 1024) 15,532 → 64 时 **14,976（−556 MiB）**，decode/接受率一字不差；32 只再省 18 |
| `--image-max-tokens` / `-min-tokens` | 1024 / 1024 | 见下；不设 = 2048² 直接 OOM |
| `--reasoning-budget` | 1024 + `deepseek` | 本 build 思考很长，**客户端 `max_tokens` 必须 ≥ 预算**，否则只出推理链、正文为空 |
| **`--cache-ram` / `--ctx-checkpoints`** | **1024 / 8** | **吃主机提交、不吃显存**。默认 8192/32 ≈ **10.1 GiB**，比这类机器的实际余量还大 ⇒ 长会话选槽时在 `ggml_cuda_copy_tensor_n` 里 OOM。详见 **§5.8** |
| Router 级 | `--sleep-idle-seconds 900` | 常驻 29.5 GiB 工作集 / 45.8 GiB 提交（47.4 GiB 机器只剩 5.8）；空闲卸载后 0.86 GiB，唤醒 ≈24 s |

**视觉图片 token（先算再试）**：mmproj `clip` / image_size 768 / patch 16 / merge 2 ⇒
`image_tokens = (W/32)×(H/32)`，实测逐档吻合（1024²=1015、1536²=2295、1920²=3591）。
**1920² 是不设上限的天花板；2048² 直接 `CUDA OOM`（`cuMemSetAccess` failed，子实例退出）**。
设 `--image-max-tokens 1024` 后**任意分辨率都安全**（实测 6000×6000 = 36 MP 通过，1,015 token/图），
而且 1024 正是 Qwen-VL 自己的告警阈值（`require at minimum 1024 image tokens`）。
下限只影响质量（低于 1024 接地/小字会糊），**显存只由上限决定**；每 +1,024 token ≈ −150 MiB。
量法：[`./scripts/vision_probe.py`](./scripts/vision_probe.py)（纯 stdlib，逐档记录 token/显存/是否打死服务）。

**纯文本变体（同一份权重两档）**：生成器里给变体加 `no_mmproj: true`（ini 不写 `mmproj =`）+ `drop: [image-*-tokens]`，
显存方程按 `mmproj_mib` 扣掉塔。实测 **n=33 → 14,682 MiB（余 1,629）、RAM 28.7 GiB、55–58 t/s**，
比视觉版少 0.8 GiB 内存 —— 这是 16GB 卡上「既要 262K 又要省内存」的最优折中。

**DSpark / DFlash / Eagle3 都需要 sidecar 草稿模型**：`--spec-type` 13 种里只有 `draft-mtp` 用模型自带预测头；
`draft-dspark/dflash/dflash2/lilicorr/eagle3` 全部需要配套草稿模型（二进制里 `DFlash requires ctx_tgt and ctx_dft`）。
**判断依据是「本地有没有配套草稿文件」，不是「build 支持 draft-dspark」。**
免草稿的 `ngram-*` 实测只对「大段复读原文」有效（自由文本 45.1 ≈ 不开 46.1）。

📎 完整报告（阶梯数据 / 失败证据 / 工程经验）→ [`references/sessions/20261130-qwen36-q8-mtp-vision-report.md`](./references/sessions/20261130-qwen36-q8-mtp-vision-report.md)

### Step 4：安全配置（WSL2 + Agent 对接）

```bat
set "API_KEY=sk-local-001"
set "CORS_ORIGINS=http://localhost:* https://localhost:*"
```

| `--host` 值 | WSL2 连通性 | 说明 |
|-------------|------------|------|
| `127.0.0.1` | ❌ 不通 | WSL2 NAT 下 localhost 隔离 |
| `0.0.0.0` + `--api-key` | ✅ 通 | WSL2 用宿主机 vEthernet IP 访问 |
| `.wslconfig` 开 `networkingMode=mirrored` | ✅ 通 | Win11 22H2+ 方案 |

**Agent 接入示例**：
```python
from langchain_openai import ChatOpenAI
llm = ChatOpenAI(
    base_url="http://<宿主机IP>:8080/v1",
    api_key="sk-local-001",
    model="Qwen3.5-2B-Q4_K_M",
)
```

**VS Code 自定义模型接入（customendpoint / chat-completions，2026-08-29 实测）**：
- URL 用 `http://<宿主机IP>:8084/v1`：VS Code 跑在 **WSL 远程**时 `localhost` 指 WSL 内部，NAT 模式与 Windows 宿主隔离 → `ECONNREFUSED 127.0.0.1:8084`；或 `.wslconfig` 开 `networkingMode=mirrored`（Win11 22H2+）后可直接 `localhost`
- **ECONNREFUSED 双根因排查**：① 端口无服务（先启动启动器，`netstat -ano | findstr :8084`）② 跨主机 localhost 隔离（URL 改宿主机 IP）
- 宿主机 IP 获取：WSL 内 `cat /etc/resolv.conf | grep nameserver` 或 `ip route | grep default`
- 配置要点：`maxInputTokens` 必须 ≤ 服务端 `-c`（64K→约 60000，128K→128000）；`settings` 键名须与模型 `id`/`name` 一致；`supportsReasoningEffort` 勿含 llama-server 不支持的 `"none"`（建议 low/medium/high）；`apiKey` 与启动器 `--api-key` 一致
- 服务端须 `--host 0.0.0.0` + `--api-key`（见上表）

**401 排查与 key 轮换（可移植脚本，2026-12-05 新增）**：
- 服务端日志对拒绝的 key 只有一行 `W srv operator(): unauthorized: Invalid API Key`，**没有 IP / UA / 路径**（`-lv` 也不补）。用 [`scripts/auth_diag_proxy.py`](./scripts/auth_diag_proxy.py)：`--scan <log>` 回放已有日志的 unauthorized 时间线；要抓现行就 `--port 8092` 起个 stdlib 反向代理，401 会打印来源 IP、归属（本机 / 局域网 / 外网）、User-Agent、携带 key 与当前有效 key 的指纹对比。所有路径可覆盖：`--root` / `--key-file` / `--log-file`，对应环境变量 `LLAMA_ROOT` / `LLAMA_KEY_FILE` / `LLAMA_LOG_FILE`。
- 换 key 用 [`scripts/rotate_api_key.py`](./scripts/rotate_api_key.py)：`--launcher-dir` / `--key-file` / `--no-regen`；`--show` 看当前 key 来源，`--check` 只扫描、返回 1 表示旧 key 还以字面量留在 live 文件里，`--scope all` 连 `plan/`、`logs/`、`backup/` 副本一起清。重新生成用**当前解释器**并只找 `update_launchers.py` / `update-launchers.bat`，找不到就跳过 —— 不再硬依赖 `.venv`。

**key 的存储形态：文件优先 + 不上命令行（2026-12-05 实测）**：
- **别指望换文件格式**（JSON / YAML / 加密）能提升安全性：`llama-server` 启动时终究要拿到明文，真正决定暴露面的是**明文最终去了哪**。
- **头号漏洞是命令行**：Router 会把自己收到的 CLI 参数 merge 进每个子实例，所以 `--api-key "<值>"` 会把密钥写进**每个 llama-server 进程的命令行**，本用户下任何程序都能用 `Get-CimInstance Win32_Process` 读到。改成 `--api-key-file "<绝对路径>"`（本 build 支持，env `LLAMA_ARG_API_KEY_FILE`）即可，值只留在文件里：
  ```bat
  set "KEY_FILE=%~dp0api-key.txt"
  set "AUTH_ARG="
  if exist "%KEY_FILE%" (
      llama-server.exe --help 2>&1 | findstr /c:"--api-key-file" >nul
      if not errorlevel 1 set AUTH_ARG=--api-key-file "%KEY_FILE%"
  )
  if not defined AUTH_ARG if defined LLAMA_API_KEY set AUTH_ARG=--api-key "%LLAMA_API_KEY%"
  ```
  先探一次 `--help` 再决定，老 build 自动退回 `--api-key`，不会启动失败。
- **二号漏洞是文件权限**：`os.chmod(0o600)` 在 Windows 上**是空操作**（只翻只读位），新建的 `api-key.txt` 会继承父目录 ACL —— 实测带 `BUILTIN\Users:(I)(RX)`，**本机所有登录用户可读**。用 `icacls "<file>" /inheritance:r /grant:r "*<你的SID>:(F)" "*S-1-5-18:(F)"` 收紧，`rotate_api_key.py --harden` 已内置。
- **环境变量不比文件安全**（`setx` 把明文写进注册表 `HKCU\Environment`，同用户进程可读），它的价值只是"项目目录里不多一份副本"。两处并存时容易互相遮蔽：脚本现在**文件优先**，`--check` 会报"env 与文件不一致"。
- 判定口径：`icacls` 输出里**没有 `(I)` 标记**且只剩 2 条 ACE（你自己 + SYSTEM）才算收好；不要用组名匹配，组名是本地化的。

### Step 5：Tool Calling 工具调用（内置，无需安装）⭐ 2026-08-03 实测

**llama.cpp 工具调用是内置功能，无需安装任何额外 tools**。存在两套完全独立的机制：

| | **客户端 tools API**（VS Code / Hermes 用） | **服务端内置工具 `--tools all`**（Web UI 用） |
|---|---|---|
| 谁定义工具 | 客户端在请求体 `tools` 数组定义 | 服务端内置 read_file/grep_search/exec_shell_command/write_file/edit_file/get_datetime |
| 谁执行工具 | 客户端执行后回传 tool 消息 | 服务端 `/tools` REST 端点执行 |
| 前置条件 | 服务端 `--jinja` + 模型支持 | 启动参数 `--tools all`（需配合 `--jinja`） |
| 依赖关系 | **不依赖** `--tools all` | 独立 |

**关键结论（实测验证）**：
- 通过 **OpenAI API 连 VS Code 或 WSL2 Hermes：不需要 `--tools all`**，工具由客户端自己驱动，无需额外参数
- `--tools all` 仅给 Web UI / 服务端 agent 场景使用
- 脚本配置方式：
```bat
set "AGENT_TOOLS=off"   :: off=关闭(默认) | all=启用全部内置工具
if "%AGENT_TOOLS%"=="all" ( set "TOOLS_ARG=--tools all" ) else ( set "TOOLS_ARG=" )
```

**工具调用测试方案（11/11 模型全部 PASS，b10158）**：
- Phase 1 能力探测：发带 `tools` 的请求，确认模型返回 tool_call
- Phase 2 两轮工具循环：调用 → 客户端执行 → 回传结果 → 模型基于结果继续作答
- 测试工具示例：`get_current_weather {"location":"Beijing"}` → 26°C 晴朗 ✅
- ⚠️ **Phi-4-mini 不支持工具调用**（实测确认）

### Step 6：启动脚本工程化经验（2026-08-03/04 实战沉淀）

- **备份先行**：任何脚本修改前先复制到 `backup\`（如 `start-Gemma4-Launcher-WSL.bat.bak-20260803`），确认字节数一致再改动，可随时回滚
- **按模型族拆分脚本**：Gemma 专用 / Qwen 专用 / CPU 工具调用专用，端口独立（默认 8080 / 8083 / 8086，脚本顶部 `PORT` 变量可改，与现有服务冲突时调整）
- **菜单标注**：实测速度标注到标题后（`[57 t/s]`）、破限模型特殊标注、不同 B 参数量化版写清（如 12B-Q5_K_M）
- **编码选择**：见 Troubleshooting「脚本闪退」——新脚本推荐 UTF-8 + 全英文；既有 GBK 脚本保留并在编辑器中手动选 GBK

#### 6A：模型清单自动同步器 `update-launchers`（2026-08-16 新增，2026-09-17 随技能发布）

- **位置**：生成器**随本技能发布** —— [`./scripts/launcher_gen/`](./scripts/launcher_gen/)
  （`update_launchers.py` Python 3.11 纯标准库 + `update-launchers.bat` 纯 ASCII 入口 + `llama_hub.py` 交互门面）
- **怎么跑**：在**你自己的**部署目录里设两个环境变量 —— `LAUNCHER_DIR`（缺省=脚本所在目录）与 `CHAT_DIR`（模型目录；未设时回退到注册表里记的 `chat_dir`，全新机器缺失即报错退出 2）；冷启动见 `scripts/launcher_gen/README.md`
- **运行时数据**（写在 `LAUNCHER_DIR` 下）：`launcher-models.json` 注册表（UTF-8）、`preset-overrides.json` 参数源、`backup/` 自动备份
- **作用**：扫描 `<models-dir>`，自动同步 4 个工件——`start-CPU-Toolcall-Launcher.bat` / `start-Gemma4-Launcher.bat` / `start-Qwen-Launcher.bat` / `models-config.ini`（Router preset）
- **新架构接入（2026-12-05 起随本技能发布）**：
  `--arch-probe <dir>` 只读打印 arch / 层数 / 专家 / 分片 / engram / 内嵌 MTP / 命中 profile 的 required 参数；
  `--add-model <dir> [--minimal] [--yes]` 按探针写一条 **AUTO 布局**条目（不写 `n-cpu-moe` / `n-gpu-layers` / `-ot`）。
  两者都**不需要注册表**，所以新机器接第一个模型时就能用。分片 checkpoint 只认 `-00001-of-NNNNN` 为模型入口。
  - 模型目录被删 → 自动移除对应变量/菜单/启动块并重编号菜单；ini 僵尸段同步清除
  - 新模型目录出现 → 按家族自动生成默认参数条目（菜单标 [NEW]）：gemma→Gemma4 启动器（自动配对 gemma4_mtp draft 生成 +MTP 条目）/ qwen→Qwen / lfm→CPU / 其他→Qwen
  - 每次写入前自动备份 `backup\<名>.bak-YYYYMMDD-HHMMSS`
- **用法**：双击（报告+确认）| `--check` 干跑（预览写 `backup\preview\`）| `--yes` 全自动 | `--extract` 从 3 脚本重建注册表 | `--no-scan` 按注册表原样渲染（回归）
- **要点**：手工调参改注册表 JSON 而非直接改 3 个启动脚本（会被覆盖）；生成器严格按各脚本编码写出（Gemma4/Qwen=GBK 无 BOM、CPU/ini=ASCII、CRLF）；ini 相比旧 generate_ini.bat 修复了「文件名含 mtp 即被排除」的 bug（内置 MTP heads 模型现在也能进 Router）

**工程缺陷修复经验（2026-08-29 实测）**：
- `make_auto` 生成 group **必须带 `"t":"group"`**；`build_varmap`/`render_launcher`/`main` 三处遍历 region 均须 `.get("t")` 防御——缺 `t` 键会 `KeyError: 't'`，**第二次同步必崩**（`--audit` 也在对应启动器前中断，掩盖后续所有问题）
- 多行参数串（`layer_seg`/`extra`）内嵌 `\n` 与 CRLF join 混合 → body 产生**孤立 LF**（bat 字节级污染）→ 构造 body 时先 `s.split("\n")` 扁平化再 `"\r\n".join`
- **字符串 replace 注入参数会静默失败**（行顺序假设错误时）：注入后必须断言验证（统计 `--reasoning-budget 8192` 出现次数）；曾仅 `--metrics` 落地、budget/format/ubatch 全部漏掉
- `render_launcher` 增加**重复 goto 断言**（拦截手工漂移块/重复标签回归，goto 只命中第一个块导致旧参数生效）
- `QUANT_RE` 需覆盖新量化名（`IQ\d_S` 等），否则菜单量化显示 `?`
- mmproj dtype（F16/F32/BF16）编码在文件名：`--fix-mmproj` 把静态引用同步到磁盘最新文件；自动条目按 mtime 最新优先

#### 6B：参数知识库 + 26B 长会话降速实测修复（2026-08-16）

**参数参考集（三源治理）**：
- `model-profiles.json`：官方/实测参数卡片（Gemma4 全系含 QAT、Qwen3.6/3.5、GLM、Devstral、LFM、Phi 等，含采样/ctx/KV/MTP 规则/来源 URL/verified 级别）。官方 Gemma4：temp 1.0/top-p 0.95/top-k 64、256K ctx、QAT 唯一官方量化 UD-Q4_K_XL、MTP n-max 2 起步+2GB 内存；Qwen3.6 精确编码 temp 0.6/通用 1.0
> 📎 **参数参考集**：[`./references/assets/model-profiles.json`](./references/assets/model-profiles.json)。
> ⚠️ 它**只是一份参考集，不是任何东西的快照**：`verified: official` 的来源 URL 采集自厂商文档，本技能**未逐一复核**，用前请自行确认可达性；`verified: measured` 是作者本机实测（**硬件相关，只是参考点，不是保证**）。生成器读的是*你自己*的那一份。
- 新模型自动条目三源合并：家族模板 → 知识库匹配覆盖 → 用户注册表最终覆盖；报告标注 profile 来源
- `update-launchers.bat --audit`：GGUF 头解析（arch/层数/SWA/KV 维度）+ KV 内存估算 + 采样对比 + 16GB 显存红绿灯，只读

**26B-A4B QAT 长会话降速根因（实测，2026-08-16）**：
- 真相：Gemma 4 是 SWA 混合注意力（30 层中 28 层滑动窗口 1024）→ **KV 极小（64K 仅 ~0.4GB），KV 膨胀论不成立**；瓶颈是 14.25GB 权重 + draft + mmproj 使 16GB 极度临界
- 实测基准（51K 上下文 tg t/s）：旧基线（ngl 硬编码+draft 层 24）**10.6**；draft 全 CPU **26.9**；`--fit on --fit-ctx 65536`（权重留 ~2.4GB 在 host）+ draft 层 8 **72-93**（~7 倍）
- 关键证据：S1 日志 `offloaded 31/31 layers to GPU`（13,573 MiB）+ KV 839MiB + draft 425MiB + mmproj ≈ 超过 16GB → CUDA graph 回退 → 解码阶梯下降；`--fit` 自动分层后恢复
- 修复已写入启动脚本：菜单 6/8/17 与新增菜单 9「纯文本 Agent」：移除硬编码 -ngl（fit 自动分层；本 build fit 默认 on 但 ngl 被用户设置时会 abort）+ `--fit-ctx 65536` + `--gpu-layers-draft 8` + `--keep 8192` + `--metrics`；agent 变体块内预算 2048
- **带 mmproj 时 ctx_shift 被自动禁用（源码）**；纯文本 + `--context-shift` 仅对 **n_predict=-1 无限生成**生效（b10158 实测：有限 n_predict 仍在 64K 截断）。纯文本项核心收益是**前缀缓存复用**（实测第二轮 prompt_n=7，不再全量重算历史）
- **128K 上探可行**：26B-A4B ctx_train=262144；SWA 使 KV 随 ctx 增长极小（128K 仅 ~1.0GB）；128K 是官方甜点（MRCR 128K 八针 26B=44.1%，256K 质量衰减）。实测 100K 上下文 pp=1480/tg=45.5 无 OOM 无截断。已新增菜单 9「26B-QAT + MTP 128K 多模态」并将纯文本 Agent 项升 128K（`-c 131072 --fit-ctx 131072 --timeout 300`）；26B 破限版菜单 14/15 已 fit 化（删硬 ngl + gld 8 + metrics，实测 tg=70）

| 参数 | 推荐值 | 适用场景 | 理由 |
|------|--------|---------|------|
| `-ngl` | 99 | GPU 全卸载 | 16GB 显存全量利用 |
| `-fa` | on | 所有模型 | FlashAttention 降显存 |
| `-np` | 1 | 单卡单用户 | 防多批次显存叠加 |
| `-t` | 10-16 | 全场景 | 物理核数，防 Windows oversubscribe |
| `--batch-size` | 1024 (GPU) / 256 (CPU) | 分场景 | GPU 用大 batch 提吞吐，CPU 用小 batch 保内存 |
| `--cache-type-k/v` | q8_0 (GPU) / q4_0 (CPU) | 分场景 | QAT 模型必须 q8_0；CPU 场景可降 |
| `--load-mode` | `none`（GPU 常用） | Windows | ⚠️ **不得再写 `--no-mmap`**（已废弃）。且 **mmap + `--n-cpu-moe` 会掉 60% prefill**，见 §5.4 |
| `--batch-size` + `--ubatch-size` | 成对 1024 或 2048 | 全场景提 prefill | ⚠️ **必须成对提升**，只改 `-ub` 无效，见 §5.3 |
| `--host 0.0.0.0` | 必设 | 服务部署 | WSL2 + 局域网访问 |
| `--sleep-idle-seconds` | `900`（或 `-1`） | Router 级 | 空闲卸载：常驻 RAM 29.5 GiB → 卸载后 0.86 GiB，唤醒 ≈24 s；`-1` = 永不卸载。见 §6C |

#### 6C：参数调优中心的四条不变量（2026-12-01 实战沉淀）

> 给"能点几下就改参数"的界面加新旋钮时，以下四条踩过的坑必须一次过：
> 复现步骤与证据见 [`./references/sessions/20261201-launcher-tuning-ui-report.md`](./references/sessions/20261201-launcher-tuning-ui-report.md)，
> 单独改 bat 里某个 Router 级参数的实现见 [`./scripts/router_knobs.py`](./scripts/router_knobs.py)。

| # | 不变量 | 为什么（踩过） |
|---|---|---|
| 1 | **写入后必须重载内存态** | 「更新清单/同步启动器」只写文件；不 `reload` 的话，紧接着进的指南/诊断/调优中心看到的还是旧模型 —— 用户会以为同步失败 |
| 2 | **估算入口必须用「合并后的有效参数」** | 变体/继承条目只带自己的 3–4 个键，拿它算显存会把 `ctx` 退回默认值（实测把一个 14,682 MiB 的工作点算成 12,140） |
| 3 | **读数必须走统一访问器** | 实测点从 `tuning.measured` 迁到 `tuning.measured_realctx` 后，仍读旧键的表格把 9 个实测点显示成「无记录」 |
| 4 | **数字只做项号，别当快捷键** | 参数涨到 12 项后，原本的 `7/8/9`（重建/清除/采样）与项号冲突，按 `7` 会进错分支 |

配套两条经验：

- **Router 级参数（`--sleep-idle-seconds` / `-t` / `-np` / `--models-max`）改 ini 一律无效** ——
  Router 会把 CLI 参数 merge 到每个 preset 之上（`preset.merge(base_preset)`）。它们只能改启动 bat，
  改完**必须重启 Router**，并用 `router_args_probe.ps1` 核实真实生效值。
- ⚠️ **`load-mode` 不在这张名单里**（2026-12-05 更正）：它是**模型级键**，正确位置是 ini 的 `[*]` 默认值，
  再由个别模型段覆盖（Qwen4 覆盖成 `mmap`）。**绝对不要写进 Router 的 CLI** —— CLI 会压过所有段，
  那样 per-model 的 `mmap` 就废了（10.73 GiB engram 会进私有提交）。
- **速调中心从 2026-12-20 起含全部 17 个可调项**：原 5 项（ctx-size/n-cpu-moe/cache-type-k/v/batch-size）+
  新增 12 项；其中 `load-mode` / `lazy-mode`（枚举，选项由启动器下发 `options`）与
  `override-tensor`（`张量正则=设备`）是 Qwen4 engram 三件套；其余为整数项：
  `ubatch-size`、`parallel`、`spec-draft-n-max`、`spec-draft-n-ubatch`、`reasoning-budget`、
  `image-max-tokens`、`image-min-tokens`、`cache-ram`、`ctx-checkpoints`。
  17 项都已进 `TUNABLE_INI_KEYS`（生成器所有），unset 后旧 ini 行会被清掉；
  `--params-preview --json` 的每个可调项带 `limits`（数值型）或 `options`（choice）——非数值类型的 `limits` 为 null。
  `cache-ram` / `ctx-checkpoints` 是**主机提交预算**（不占显存），换算与实测见 §5.8；
  `ubatch-size` / `parallel` / 草稿参数 / 视觉 token 的口径见 §5.3–§5.7 与视觉 token 段。
- **改 bat 要按字节来**：[`scripts/router_knobs.py`](./scripts/router_knobs.py) 的做法是标准答案 ——
  ASCII 严格解码、保留原 EOL（CRLF 不被改成 LF）、只改一行且保留行尾 ` ^`、写后断言该 flag 恰好出现 1 次、
  值未变就不写盘、同一秒多次备份自动加后缀、并同步 bat 注释里的 `[router-knobs] k=v` 标记。
  手工「字符串 replace 注入参数」在这个仓库里静默失败过，必须断言。

#### 6D：主题提交与索引（2026-12-05 沉淀）

> 一次会话常同时改「代码 × 配置 × 文档」。全塞进一个 commit，事后既查不到、也回滚不了。
> 规则只有一句：**一个 commit = 一个可复述、可验证的主题**。

- **先分主题，再 `git add`**：按「修了什么行为」分组（例：鉴权来源分类 / 预算读数 / 预览副作用），不要按文件类型分组。
- **提交前看暂存集**：`git status --short` + `git diff --cached --stat`。密钥文件（`api-key.txt`、`.llama-server-keys.json`）、日志、`backup/preview/` 永不入库。
- **提交信息写三段**：现象 → 根因 → 修复；正文逐条列改动，便于 `git log --grep` 检索。
- **提交后打印证据**：`git log --oneline -1` + `git show --stat HEAD`，确认只含预期文件；工作区只剩本来就未跟踪的本地产物。
- **维护主题索引（可选但强烈推荐）**：单独一份 Markdown 按主题列「主题 → 文件 → 你要看的东西」。锚点用**文件名**，不用本机提交号 —— 提交号只对当前仓库有意义，复制到技能或别的机器上就是噪声。
- **索引只写方法，不写实例**：把「怎么分组、怎么验证」写进技能；「这次分了哪几组、哈希是多少」留在项目仓库。

## 五、MoE 显存预算与卸载 ⭐ 2026-09-13 新增（主机提交见 §5.8）

> 面向 16GB 卡跑 20GB+ MoE 模型（Qwen3.6-35B-A3B / Gemma4-26B-A4B 等）。
> 详细实测数据与推导见 [`./references/guides/20260913-moe-offload-community-research.md`](./references/guides/20260913-moe-offload-community-research.md)。

### 5.1 ★★★ `--fit` 与 `--n-cpu-moe`：机制真相（v3.11 修订）

`--n-cpu-moe N` 内部编译成一组 `-ot` 张量覆盖（`blk.0..N-1` 的 `ffn_*_exps = CPU`）。
**旧结论「fit 因此从未运行」已被推翻** —— 机制与操作建议要分开看：

| 观察 | 事实 |
|---|---|
| 早期 build 的 A/B：`--fit on` 开/关**测速无差别**（26B-A4B） | fit **运行了**，只是判定 `no changes needed`（配置本来就够），**不等于没运行** |
| b12274 / b12359 实测（262K + 34 层 + MTP + mmproj） | fit 用 **1.01 s** 跑完并输出判决行：`projected to use 12236 MiB ... will leave 2935 >= 2129 MiB, no changes needed` |
| 投影**不足**时它会不会真的下调 | ⚠️ **未验证**（无 `--no-alloc` 类零风险探针；强行试 = OOM/不稳定） |

⇒ **操作建议不变、理由要改**：MoE 条目仍**只写 `--n-cpu-moe N`**，但原因不是"fit 无效"，而是：

1. fit 只能**验证**余量，**不能证明**它在不足时会救你 ⇒ **不能当安全网**；
2. 显存预算必须自己算（§5.2）；
3. 但体检时**值得**临时加 `--fit on` + `-lv 5`（判决行是 TRACE 级），把那行当健康指标：

```
projected to use 12236 MiB of device memory vs. 15172 MiB of free device memory
will leave 2935 >= 2129 MiB of free device memory, no changes needed
                ↑ 投影余量 X   ↑ 程序要求的最低余量 Y（本机 2129）
```

**真实富余 = X − Y**。实测：262K 生产配置只剩 **204 MiB**（🔴 红线）；
同配置换成 36 层可回到 >1 GiB（🟢，但 prefill 慢 2%–5.3%）。
判决行怎么读、三档判定、升级验收流程见 [`references/guides/version-upgrade-and-vram-budget.md`](./references/guides/version-upgrade-and-vram-budget.md)。

### 5.2 显存预算方程（替代粗糙的固定比例）

```
N = ceil( (W_non + KV + mmproj + draft + compute_buf − (VRAM − margin)) / E_layer )    0 ≤ N ≤ L
```

- `W_non` / `E_layer` 从 **GGUF 张量表**直读（`ffn_*_exps` 归专家，`ffn_gate_inp`/`ffn_*_shexp` **不算**）
- **`N` 不是 `ceil(层数 × 固定比例)`**：专家字节**按层非均匀**（实测层间极差 0% / 17% / 17% / **31%**）
  ⇒ 必须用**真实累积曲线** `cum(N) = Σ per_layer[0..N-1]`
- 输出**区间** `[N_opt, N_safe]`：`N_safe` 写进 `params`，`N_opt..N_safe` 作为实测阶梯
- ⚠️ **单点标定推不出斜率** —— 没有标定数据时**明说「未标定」，不要编系数**

**两条独立方法互证**（可信度依据）：GPU 行为反推 **531 MiB/层** vs 张量表直算 **518 MiB/层** ⇒ **差 2.5%**。

### 5.3 ★★ prefill 免费杠杆：`--batch-size` / `--ubatch-size` **必须成对提升**

> ⚠️ **陷阱**：llama.cpp 要求 `n_ubatch ≤ n_batch`，超出部分**静默 clamp，不警告**。
> **只改 `-ub` 完全无效**（实测 512/512 与 512/2048 的 VRAM **一 MiB 不差**）。

| batch / ubatch | prefill t/s | decode t/s | VRAM |
|---:|---:|---:|---:|
| 512 / 512 | 955.6 | 59.6 | 11,628 MiB |
| 1024 / 1024 | 1,426.5（+49%） | 62.2 | 11,710 MiB |
| **2048 / 2048** | **1,866.7（+95%）** | 62.0 | **11,872 MiB** |

**机制**：CPU 侧专家张量**每层每个 ubatch 搬运一次，与 ubatch 大小无关** ⇒ ubatch 越大摊得越薄；**解码不受影响**。
代价：compute buffer 增大（标定斜率 **≈0.16 MiB / batch 单位**）。

### 5.4 `--load-mode none` 不是「顺手换新写法」

社区实测：**mmap + `--n-cpu-moe` 会掉 60% prefill**（同一二进制 22.7K 上下文 **1,293 → 2,145 t/s**）。
⇒ `--no-mmap` → `--load-mode none` 是**性能修复**，不是废弃改名。

⚠️ **但它不能写在 Router 的 CLI 上**（2026-12-05）：CLI 参数优先级是
`CLI > 模型段 > [*]`，一条 `--load-mode none` 会压过**所有**模型段。
Qwen4 的 engram（10.73 GiB `per_layer_token_embd`）必须 `mmap + lazy-mode on` 从 SSD 流式读，
否则 10.7 GiB 进 RAM/提交。正确做法：把 `load-mode = none` 放进 preset 的 `[*]`
（`preset-overrides.json -> global`），需要覆盖的模型在自己的 `params` 里写 `load-mode = mmap`。

### 5.5 `n-cpu-moe` 实测参考

⚠️ **任何「最优 n-cpu-moe」结论都必须同时标注**模型**和**测量 ctx** ——
小 ctx（`llama-bench` 的 512）与真实 ctx 下**不只是数值不同，连最优位置都可能不同**。
下表刻意带全两列，**不要跨行横比**：

| n-cpu-moe | 模型 | 测量 ctx | tg t/s |
|---:|---|---:|---:|
| 17 | Gemma4-26B-A4B | 131072 | 40.3 |
| 20 | Qwen3.6-35B-A3B (Q5) | 65536 | **68.8** |
| 25 | Gemma4-26B-A4B | 65536 | 40.0 |
| 27 | Qwen3.6-35B-A3B (Q5) | 65536 | 62.0 |
| 30 | Gemma4-26B-A4B | 65536 | 36.0 |
| 34 | Qwen3.6-35B-A3B (Q4_K_P + MTP) | 262144 | 55.6 |
| 36 | Qwen3.6-35B-A3B (Q4_K_P + MTP) | 262144 | 58.2 |
| 32 | Qwen4-35B-A3B UD3.5 (MTP4, Q8_0 engram) | 45465 | **92.1** |
| 34 | Qwen4-35B-A3B UD3.5 (MTP3, Q8_0 engram) | 45465 | 85.3 |
| 31 | Qwen4-35B-A3B UD3.5 (MTP3, Q8_0 engram) | 45465 | 84.9 |

⇒ 同模型同 ctx 下，**卸载层数越多越慢**（Q5：n=20 → 68.8 vs n=27 → 62.0）
⇒ 卸载量应**贴住显存判据下限**，而不是「越保守越好」。

> ⚠️ **Qwen3.6 那两行不是"越卸载越快"的反例**：它们测的是 **25-token 短 prompt 的 decode**，
> 且 34→36 把 MTP 接受率从 0.486 推到 0.532（配置级、三组交错一致）；同一配置在 **12.9K 长上下文**下
> 36 层 **prefill 反而慢 2%–5.3%**、decode 持平。这正是"不能跨工作点横比"的活例子。
> ⇒ **不要为提速改 `n-cpu-moe`**；只在需要显存安全垫时上调（余量 2333 → 3593 MiB，代价 ~1 GiB RAM）。

### 5.6 ⚠️ 两条路径必须同步（FND-064 会复发）

菜单启动器（`.bat`）与 Router（`models-config.ini`）是**两套独立生成路径**。

**preset→ini 生成机制（2026-12-31 实锤）**：`models-config.ini` 由 `update_launchers.py` 从 `preset-overrides.json` 渲染（L2655 render / L2620 preset entry / L3418 DEC-001 新模型确认门）。面板「同步启动器」= 重渲染 → **手改 ini 必被覆盖**（12-31 实锤：mtp3/t24/n32 被刷回 n34/mtp2）。改参数的正确姿势：preset `params`（或 hub `--param-set <dir> <key> <value> --yes`），实测值进 `tuning.measured_realctx`（append-only）；derive「existing values preserved」，preset 对齐后同步不回退。
**手动改了 override 后必须跑一次更新器**，否则 `.bat` 侧仍是旧值 ——
不走 Router 直接双击启动器 = **再次 OOM**。（本会话断言上线后立刻抓到此复发。）

**note_en 字段（2026-12-31，DSH 面板全英文界面）**：`preset-overrides.json` 的模型条目（含 `variants[]`）可选写英文 `note_en`（与 `note` 同 `|` 分段结构）。`llama_hub --params-preview --json` 据此输出 `noteUserEn/noteDevEn`（`_split_note` 拆用户层 ≤3 句 / 开发台账层）；面板英文界面用 `noteUserEn`，缺失诚实兜底中文 `noteUser`。英文用户层关键词：red line / max_tokens / parallel / recommended / must / floor / never enable / never add / fallback / OOM / hard rule；ini 注释里 `用户:` 开头的段 = 显式用户层（中英通用，最高优先）。

**补充（2026-11-15）：Router 的 CLI 参数会覆盖 preset。** 源码 `tools/server/server-models.cpp`：

```cpp
// overlay router's own CLI args on top of every model preset
for (auto & [name, preset] : final_presets) { preset.merge(base_preset); }
```

⇒ ini 写 `parallel = 3`、启动器写 `-np 1` ⇒ **生效的是 1 槽**（`parallel` 是死参数）。
⇒ 反过来也别以为"ini 写了就安全"：真把 `-np` 调到 3，同一份 34 层配置只剩 **2189 MiB**（越线）。
⇒ **判断参数是否生效不要读文件**，用 [`scripts/router_args_probe.ps1`](./scripts/router_args_probe.ps1) 向运行中的 Router 要渲染结果。

### 5.7 `--moe-cache-mib`：默认关；这类卡上开了大概率更慢（2026-11-15 实测）

`--moe-cache-mib N` 把**留在 CPU 的** MoE 专家按 LRU 缓进显存，只有 miss 才上传；主要作用于**小批量解码**（≤32 token/批），大批量 prefill 走另一条路径。默认 `0`（关），**仅升级驱动/二进制不会自动开启**。

| 前提 | 判据 |
|---|---|
| ① 显存能空出 **≥ 10% 专家总量** | 上游建议值；先算 §5.1 的真实富余 |
| ② 负载以小批量解码为主 | Agent 单流 ✅ / 批量离线 ❌ |
| ③ 能观测命中率与传输开销 | 拿不到 ⇒ 变慢也无法归因，先别开 |

实测（16GB + Qwen3.6-35B-A3B + 34 层 CPU 专家 + MTP + mmproj，**8K 上下文**）：

| 缓存 MiB | 0 | 256 | 512 | 1024 |
|---|---:|---:|---:|---:|
| 解码 vs 关闭 | 基线 | **-31% ~ -34%** | **-34% ~ -41%** | **-36%** |

262K 上下文**放不下**（真实富余仅 204 MiB）：这是"不做该实验"的原因，不是"没测出来"。
⇒ **本类配置保持 `--moe-cache-mib 0`**；上游 2.2× 的前提是 93.7 GiB 模型 + 18.6 GiB 缓存 + RTX 5090，与本机无关。
**⚠️ 2026-12-31 四重死刑（Qwen4-35B UD3.5，b13810）**：`1536 MiB = -49%`（40.6 vs 81.5@45K）、`512 MiB = -58%`（36.0 vs 85.3@45K）；加上面两组（11-15 的 -31~-41%、12-05 的 -42%），**四次独立实测全负**。机理：256 专家 × 每 token 8 routed，命中率必然低；miss 开销 + PCIe 搬运 + 显存挤压（余量 3,119→463 MiB）三重打击。`moe-cache-fit` 不必再试（同一机理）。
详见 [`references/sessions/20261115-v1-upgrade-moe-cache-report.md`](./references/sessions/20261115-v1-upgrade-moe-cache-report.md) 与 [`references/sessions/20261231-qwen4-100tps-sprint-report.md`](./references/sessions/20261231-qwen4-100tps-sprint-report.md)。

### 5.8 ★★★ 主机提交（commit）：`--cache-ram` / `--ctx-checkpoints` ⭐ 2026-12-04 实测

> **一句话判据**：`CUDA error: out of memory` 出现在 `ggml_cuda_copy_tensor_n`（或
> `cudaStreamSynchronize`）里、且退出码是 **`-1073740791`（0xC0000409）** ⇒
> **去查「提交」，不要去降 `n-cpu-moe`。**

**显存和提交是两条独立的线，必须分开算。** 提交 = 物理内存 + 页面文件，全机共享；
llama.cpp 保存 slot 状态（prompt cache / 上下文检查点）用的是**钉住的主机页**，
走的正是提交。而 `--n-cpu-moe` 卸载出来的专家必须留在私有内存里
（`--load-mode none`）⇒ **卸载越多，显存越松、提交越紧**，两堵墙在互相逼近。

| llama.cpp 参数 | 默认 | 吃什么 | 折算 |
|---|---|---|---|
| `--cache-ram`（prompt cache 上限） | **8192 MiB** | 主机提交 | 8.0 GiB |
| `--ctx-checkpoints`（别名 `--swa-checkpoints`，每 slot） | **32** | 主机提交 | 32 × ~68 MiB = **2.12 GiB** |
| 合计默认预算 | | | **≈ 10.1 GiB** |

**实测尺度**（Qwen3.6-35B-A3B Q8_K_XL，262K ctx + MTP + 视觉 + `--n-cpu-moe 34`）：

| 项 | 实测 |
|---|---|
| 一条 64K 会话的 prompt cache 状态 | **861.6 MiB**（其中 MTP 草稿 126.8 MiB） |
| 一个上下文检查点 | **67.8 MiB** |
| 子实例私有提交（模型常驻） | **44.77 GiB** |
| 机器提交上限（47.4 GiB 物理 + 20 GiB 页面文件） | **67.37 GiB** |
| 崩溃时的提交余量 | **≈ 2.2 GiB** ← 10.1 GiB 的默认预算 vs 2.2 GiB 的余量 |

⇒ 短会话只有几十 MiB 状态，**几天都不炸**；一旦「长会话 + 多轮 + 浏览器常开」同时在场就必炸。
这就是「日常聊天一周没事，某天长文档会话直接死」的完整解释。

**修法与实测 A/B**（只改两个主机侧参数，速度几乎不变）：

| 配置 | decode | 提交峰值 | 余量 | 前缀缓存 |
|---|---|---|---|---|
| 默认 `8192 / 32` | 57.58 t/s | **66.43 GiB** | 0.94 GiB | 4 步走完（已贴边） |
| `cache-ram 0 + 检查点 0` | 57.84 t/s | 65.46 GiB | 1.91 GiB | ❌ **丢缓存**：整段重算 64,088 token |
| **定稿 `1024 / 8`** | **57.65 t/s** | **65.79 GiB** | **1.58 GiB** | ✅ `prompt_n = 11` |

⇒ **`1024 / 8 = 1.55 GiB` 就够**；不要用 `--cache-ram 0` 换安全（省下的提交远不如丢掉的前缀缓存值钱）。

**四条不变量**

| # | 不变量 | 为什么（踩过） |
|---|---|---|
| 1 | **显存与提交分开算**，两条线各立判据 | 「显存还有 1 GiB 富余」与「提交只剩 2.2 GiB」可以同时成立；只看 `nvidia-smi` 永远看不到这个坑 |
| 2 | **`n-cpu-moe` 调大 = 显存松 + 提交紧** | 卸载是**在两堵墙之间移动**，不是单向优化；缺内存时先降 `cache-ram`/检查点，别急着加卸载 |
| 3 | **默认值要按「别人的机器」审** | `8192 + 32×68 ≈ 10.1 GiB` 对 32 GiB 内存的小模型机器合理，对「45 GiB 模型 + 浏览器常开」的机器致命 |
| 4 | **失败特征比错误文案可靠** | `ggml_cuda_copy_tensor_n` + `cudaStreamSynchronize` + `-1073740791` / `0xC0000409`（fail-fast abort，Router 不会自动重拉） |

**量法**：[`./scripts/commit_probe.py`](./scripts/commit_probe.py)（纯 stdlib、只读）——
打印物理/页面文件/提交上限/已用/余量 + 各 `llama-server` 的私有提交，
并用 `--budget --cache-ram N --ctx-checkpoints N` 直接判某个配置能不能活，
`--sample SECONDS` 可在跑长会话时抓提交峰值。

```powershell
python scripts\commit_probe.py                                    # 现在这台机器的账本
python scripts\commit_probe.py --budget --cache-ram 8192 --ctx-checkpoints 32   # 越线
python scripts\commit_probe.py --budget --cache-ram 1024 --ctx-checkpoints 8    # OK
python scripts\commit_probe.py --sample 120 --interval 0.5         # 跑长会话时抓峰值
```

📎 完整证据链（日志时间轴 / 排除项 / 预算推导 / 残余风险）→
[`references/sessions/20261204-longctx-oom-commit-report.md`](./references/sessions/20261204-longctx-oom-commit-report.md)

## 六、MTP Health Diagnostics（健康诊断）

服务启动后，从 `slot print_timing` 日志提取三维度：

| 指标 | 健康阈值 | 处置 |
|------|---------|------|
| `draft acceptance` (A) | > 0.5 ✅ | 0.3-0.5 ⚠️ 检查 draft 对齐；< 0.3 ❌ 换 draft |
| `mean len` (L) | 接近 `spec-draft-n-max` | 显著低于 n-max → 可试提 n-max |
| `graphs reused` (R) | > 0 ✅ | = 0 → draft 被跳过，查 arch/显存 |

**实测参考**（Q5 + Q8 draft）：`A=0.549 / L=2.10 / n-max=2 / R=283` → ✅ 全线绿。

**嫁接版实测参考**（社区微调 + 从 UD 量化版嫁接的 head）：`A=0.736 / L=2.47 / n-max=2`，解码 **64.28 → 86.51 t/s（+34.6%）**，代价 **+1,652 MiB**。

### 内置 MTP head（`nextn_predict_layers`）

部分模型（如 Qwen3.6-35B-A3B 系）**自带 MTP head**：`block_count` 比普通层多 1（如 41 层 = 40 注意力层 + `blk.40` head），
且带 `nextn_predict_layers=1`。

| 要点 | 说明 |
|------|------|
| 启动参数 | ✅ `--spec-type draft-mtp --spec-draft-n-max 2`（Qwen3.6 内置 head 工作点；**Qwen4 UD3.5 取 4**，见下方 Qwen4 行）；❌ **不要传 `--model-draft`** |
| 输出形态 | 不是**独立的** draft 模型；head 是权重的**第 41 层** |
| 显存代价 | **≈头权重字节 × 3**（实测 0.49 GiB 权重 → 1,652 MiB）；原因是 `blk.40` 专家**不被 `--n-cpu-moe` 覆盖** + draft 自己的 KV / compute / graph |
| **显存可调** | ⭐ **`--spec-draft-n-ubatch 64`**：草稿上下文的物理批默认 = 主 ubatch，但 MTP 每步只要 `n-max+1` 个 token ⇒ 调小直接省显存。实测 Q8_K_XL：默认(1024) 15,532 → **64 时 14,976（−556 MiB）**，decode/接受率不变；32 只再省 18（地板）。**这是 16GB 卡上唯一「免费」的显存来源** |
| **n-max 不是越大越好（Qwen3.6 Q8_K_XL 8K 工作点）** | MoE 带宽受限时曲线是 **1→53.1 / 2→57.4 / 3→56.1 / 4→55.4**：每多验一个草稿 token 就多一次 CPU 专家前向。**MoE 取 2；dense（qwen35 27B 等）才取 3–4**。⚠️ **Qwen4 UD3.5 例外（12-31 b13810）**：@45K/190K mtp3 +7.2% / mtp4 再 +5% 且 190K +12.2 → **取 4**（见下方 Qwen4 行） |
| **Qwen4 内嵌 MTP（qwen4exp）** | `blk.40` 是**一整块** MoE（0.55 GiB），不是普通 nextn 小头；64K 下 MTP1 比无 MTP 只多 **332 MiB**，不适用「×3」估算。实测 262K（ub1024）：n-max 1→2 是 **+16%**。**12-31 b13810 新判词（45K/190K 同语料）**：mtp3 +7.2%@45K（85.3 vs n34+mtp2 79.6），**mtp4 再 +5%（92.1）且 190K +12.2**（85.6 vs n34+mtp3 73.4；S5 n32+mtp3@190K 未测，归因为 n32×mtp4 组合）→ **取 4**。12-05「2→3 打平（接受率 0.52→0.42）取 2」是 16.5K 短上下文工况。⚠️ **n-max≥2 时 `--parallel` 必须 1**（#33673：双槽 + 深度≥2 → CUDA illegal memory access） |
| 社区微调版无 head？” | ✅ **可以嫁接** → [`./references/guides/mtp-head-grafting.md`](./references/guides/mtp-head-grafting.md)（含两个 bug、四个陷阱、验证协议） |

> ⚠️ **“模型能加载” ≠ “投机在跑”** —— 缺少 `nextn_predict_layers` 时模型照样加载成功，
> 但那 20 个张量是**死重量，永远不触发且不报错**。
> 判断依据只有一个：**`acceptance` 计数器非 null 且 > 0.3**。

> 🔧 **自动化诊断**：运行 [`./scripts/detect.ps1`](./scripts/detect.ps1)（Windows 原生 PowerShell）或 [`./scripts/detect.py`](./scripts/detect.py)（跨平台 Python，Windows/Linux/macOS 通用，Python 3.7+）一键检测 CUDA 架构、MTP 指纹、驱动版本、模型文件和显存状态。两者功能一致，改动时需同步。

<details>
<summary>🔀 跨模型族迁移检查清单（点击展开）</summary>

| 检查项 | Gemma 4 (外挂 draft) | Qwen3-30B-A3B (无 MTP) | Qwen3.6-35B-A3B-MTP (内置 heads) |
|--------|---------------------|------------------------|----------------------------------|
| `--model-draft` | ✅ 必写 | 外挂时才写 | ❌ 删除 |
| `--gpu-layers-draft` | ✅ 写（控显存） | 外挂时才写 | ❌ 删除 |
| `--spec-type` | `draft-mtp` | `draft` | `draft-mtp` |
| `--spec-draft-n-ubatch` | 可选（草稿独立上下文，省显存） | 可选 | ⭐ **必调**（默认跟主 ubatch，实测省 556 MiB） |
| 采样参数 | temp=0.7 / top_p=0.9 | temp=0.7 / top_p=0.8 / top_k=20 | temp=0.7 / top_p=0.8 / top_k=20 |
| `--chat-template-kwargs` | 不需要 | `{"enable_thinking":false}` | `{"enable_thinking":false}` |
| KV Cache | q8_0/q8_0（QAT 敏感） | q8_0/q8_0 | q8_0/q8_0（拉 64K 可降 q4_0） |
| ctx 上限 (16GB) | 12B=64K / 26B-A4B=32K | 48K–64K | **262K 可行（Q8_K_XL：n-cpu-moe 34 + MTP + 视觉实测 14,974 MiB）** |
| 视觉 | 不需要 | 不需要 | 有 mmproj 时**必须设 `--image-max-tokens`**（否则 2048² OOM） |
| MTP 诊断解读 | 读外挂 draft 的 A/L/R | 读外挂 draft 的 A/L/R | 读内置 heads 产出（R 含义不同） |

</details>

## 故障快速排查（30 秒版）⭐ 2026-08-29 新增

**连接失败 / 启动异常时按序执行**：

| 步骤 | 检查 | 判定与处置 |
|------|------|-----------|
| ① | 端口是否有服务监听 | `netstat -ano | findstr :8084`（Windows）无输出 → 先启动启动器 |
| ② | 客户端是否在 WSL 远程 | 错误含 `.vscode-server` / `$env:WSL_DISTRO_NAME` 存在 → URL 用宿主机 IP（`cat /etc/resolv.conf | grep nameserver`），勿用 `localhost`；或 `.wslconfig` 开 `networkingMode=mirrored` |
| ③ | `apiKey` 是否匹配 | VS Code customendpoint 的 `apiKey` 须与服务端 `--api-key` 一致（否则 401） |
| ④ | `maxInputTokens` 是否超限 | 必须 ≤ 服务端 `-c`（64K→60000；128K→128000） |
| ⑤ | `reasoningEffort` 值域 | 勿含 `none`（llama-server 不支持），用 low/medium/high |
| ⑥ | 参数是否 silent fail | 生成器注入后核对 `--reasoning-budget 8192` 等关键参数出现次数（见 6A 工程经验） |
| ⑦ | WebUI 报「Unable to connect to server」 | **先 `curl /health`**：200 = 服务活着 → 是**传输层**失败（十有八九是请求体超 100 MiB 的 413 提前断连），见 §3H |

## 七、Troubleshooting（常见故障排查）

| 现象 | 根因 | 解决方案 |
|------|------|----------|
| MoE 模型上 `--fit on` 毫无效果 | **FND-066**：`--n-cpu-moe` 编译成 `-ot` 覆盖，`common_fit_params()` 直接放弃 fit | MoE 条目**只写 `--n-cpu-moe N`**，移除 `--fit`（且**没有自动降级兜底**） |
| 改了 `-ub` 但 prefill 不变 | `n_ubatch` **静默 clamp 到 `n_batch`** | `--batch-size` 与 `--ubatch-size` **成对**提升，见 §5.3 |
| 手动改了 override，启动器没变 | **FND-064**：`.bat` 与 `ini` 两套独立生成路径 | 跑一次更新器；参数变更后必须复核两侧 |
| 同一模型走启动器比走 Router 慢/卡 | batch、ubatch、`n-cpu-moe` 两侧不一致 | 以 override 为唯一事实源，两侧重新生成后对拍 |
| 模型能加载但投机不加速 | 缺 `nextn_predict_layers`（或根本没传 `--spec-type draft-mtp`） | 查 `acceptance` 计数器；嫁接品见 `references/guides/mtp-head-grafting.md` |
| 嫁接产物能解析但推理结果错 | tensor offset 错位（如填充写成了整段长度） | **文件大小交叉校验**（全部张量字节 vs 真实文件长度，差 < 1%）；见嫁接手册 §3.4 |
| 变异/测试莫名其妙的假失败 | `__pycache__` 陷阱：改了**同长度**的值 + 恢复时保留 mtime | 改成长度不同的值，或先清 `__pycache__` |
| 脚本闪退无输出 | 不支持参数 / 中文注释 | 移除非支持参数，删除中文符号 |
| `invalid argument: --verbose-prefill` | b10066 不支持 | 删除参数，升级 b10070+ 后可加回 |
| `CORS is set to allow all origins ('*')` | 未设 `--api-key` | 添加 `--api-key <自定义值>` |
| WSL2 无法连接 | `--host 127.0.0.1` | 改为 `--host 0.0.0.0` |
| 小模型 ctx 被限制在 8K | 全局 `-c` 一刀切 | 在小模型目录创建 `preset.json` 覆盖 |
| `unknown command '-m'` | 新版子命令架构 | 改用 `llama-cli -m` 或 `llama-server --model` |
| `sm_89` 而非 `sm_120` | 下载了 CUDA 12.4 版 | 下载 CUDA 13.3 版预编译包 |
| MoE 模型 `draft-mtp` 报错 | 模型未训练 MTP heads | 确认模型是否支持（30B-A3B 不支持）|
| 26B 加载 OOM / 长会话阶梯降速 | 显存临界致 CUDA graph 回退（非 KV 膨胀，见 20260816 经验） | **优先 `--fit on --fit-ctx <ctx>` 自动分层**；手工 `-ngld` 40-50 仅作后备 |
| 26B MTP `acceptance` 极低 | 用了 12B 的 draft | 换 A4B 专用 MTP GGUF |
| 26B MTP 加载报 `invalid vector subscript` | 用了第三方 Q4_0 draft。官方 MTP 只有 Q8_0/BF16/F16，**从未有 Q4_0**；第三方 Q4_0 在 llama-server 的 draft 加载路径解析崩溃（**llama-cli 单独加载正常**，易误判为文件没问题） | 用官方 Q8_0 draft（`mtp-gemma-4-26B-A4B-it-Q8_0.gguf`），或以官方 Q8_0 用 `llama-quantize` 自量化 Q4_0 |
| Phi-4 64K OOM | KV Cache 超 9GB | 降 KV 到 q4_0，从 32K 逐步测试 |
| 脚本双击闪退（中文乱码） | UTF-8 中文被 cmd 按 GBK 解码，残留 ASCII 特殊字符被误解释（如 `ll=启用(默认) | off=关闭` 被拆成命令） | 方案 A：转 GBK 编码 + 删 `chcp 65001` + 去 emoji；方案 B（推荐新脚本）：UTF-8 + 全英文界面 |
| `chcp 65001` / UTF-8 BOM 无法修复闪退 | 只影响控制台显示，cmd 解析文件内容时不用它 | 不要依赖，直接改文件编码 |
| `nvidia-smi ... --format=csv,noheader` 报 noheader 不被识别 | cmd 中**逗号是参数分隔符**，`--format=csv,noheader` 被拆成 3 个参数（PowerShell 调用则无此问题） | bat 中加引号：`--format="csv,noheader,nounits"` |
| GBK 文件在 VS Code 显示乱码 | VS Code 默认按 UTF-8 打开 | 编辑器右下角手动选 GBK；或改用方案 B 全英文 UTF-8 |
| BAT `for` 循环内用 `goto` 导致只处理首文件/死循环 | `goto` 跳出会终止 `for` 循环（generate_ini.bat 踩坑） | 循环内改用 `call :子程序` 并 `exit /b` 返回循环体 |
| 含中文 GBK 脚本被外部工具转 UTF-8 损坏（U+FFFD） | 编辑器/工具按 UTF-8 重存 | 用 skeleton+LCS 合并法从 backup 恢复中文（见 `references/sessions/20260816-session-experience.md` 六节） |
| 128K 上下文加载崩溃 | 16GB 显存下权重 + 128K KV 超限 | 降 64K + 提 ngl（27B 实测反而更快） |
| 模型不支持工具调用 | 模型能力限制（如 Phi-4-mini） | 换支持模型；菜单标注 `[!] NO tool calls` |
| `invalid argument: --repetition-penalty` | llama.cpp 参数名是 `--repeat-penalty`（repetition 是模型/文档概念名） | 用 `--repeat-penalty` |
| `--chat-template-kwargs` 报 JSON parse（PowerShell 手动启动） | PowerShell 里 `\"` 不转义引号，`"{\"...\"}"` 被拆散传成 `{\\` | **PowerShell 用单引号** `'{"reasoning_effort":"medium"}'`；bat(cmd) 里 `"{\"...\"}"` 正确（CommandLineToArgvW 解析） |
| 思考型模型回答为空/截断 | 思考链（reasoning_content）先耗尽 `max_tokens` | 抽验时 `max_tokens ≥ 300`（或临时降 reasoning_effort） |
| VS Code 调用 `ECONNREFUSED 127.0.0.1:<port>` | ① 端口无服务 ② VS Code 在 WSL 远程，localhost 指 WSL 内部 | 先启动服务；URL 改宿主机 IP（resolv.conf nameserver）或开 mirrored |
| `--cache-reuse` 提示 not supported | 当前 context 类型不支持 | 移除该参数（自动禁用，无效） |
| `--no-mmap`/`--defrag-thold` DEPRECATED | 新 build 弃用 | `--load-mode mmap`；KV 碎片已内建管理 |
| WebUI 上传整本 PDF 报 **Unable to connect to server** | WebUI 把**每页**渲染成 PNG 塞进一条请求 → 请求体超 **100 MiB**（或 ctx 超限），服务端提前 413 关连接，浏览器侧表现为网络错误 | 不要用 WebUI 传整本；用 [`scripts/ocr_pdf.py`](./scripts/ocr_pdf.py) 逐页跑（≈1.4 s/页），或包成 MCP 工具给 agent 调。见 §3H |
| 请求返回 **HTTP 413 且 body 为空** | llama-server 请求体硬上限 **100 MiB**（编译期常量，无参数可调；router 与子实例同） | 拆分请求：按页/按图分批，单条 body ≤ 90 MiB（留余量）。脚本已内置切分 |
| `400 exceed_context_size_error` | 多图请求的 prompt tokens 超 `-c`；**每页 ≈1.3K tokens**（832×1200 扫描页） | 按 `ctx ÷ (每页 tokens + 每页输出)` 限批；16K ≈ 12 页；或抬高该模型 `ctx-size` 后**重启 router** |
| 改了 Router 的 ini，模型参数没变 | preset 只在 router **启动时**读取 | 重新生成配置 + 重启 router；同时同步模型 ID 里的 `16K/64K` 标记 |
| **Router 级参数**（`sleep-idle-seconds` / `-t` / `-np` / `models-max`）写进 ini 完全无效 | 它们是 **Router 自己的 CLI**，Router 会把自己的参数 merge 到每个 preset 之上（`preset.merge(base_preset)`）⇒ CLI > 段 > `[*]` | 只能改启动 `.bat`；用 [`scripts/router_knobs.py`](./scripts/router_knobs.py) 改（保 EOL/续行符/单次出现），改完**重启 Router**，再用 `router_args_probe.ps1` 核实 |
| `load-mode` 写进 Router CLI 后某个模型的 `mmap` 失效 | **`load-mode` 不是 Router 级参数**，而是模型级键：CLI 会压过所有段 | 默认值放 ini `[*]`，个别模型在自己段里覆盖（Qwen4 → `mmap`）；Router CLI 上不要写 |
| 手改 `.bat` 后启动行为变了 / 参数"消失了" | 编辑器把 CRLF 改成 LF、吃掉行尾 ` ^` 续行符、或把中文注释写成 UTF-8（cmd 按 GBK 解析） | 用 `router_knobs.py` 或生成器改；`.bat` 必须 ASCII + 原 EOL；改完 `git diff --stat` 看行数是否符合预期 |
| 点完「更新清单/同步启动器」，指南/诊断里还是旧模型 | 同步只写文件，**内存态没重载** | 同步后必须 reload 注册表；把「调优中心依赖的数据段」（sweep/source）一并补齐再汇报 |
| 界面里参数项变多后，数字键跳错页 | 数字既做项号又做快捷操作 | 数字只做项号，字母做快捷操作 |
| 界面给出的"最优档"建议一改就 OOM | 只按 t/s 排序，没看显存余量 | 双门槛：**快 ≥3 t/s 且余量 ≥1 GiB** 才建议；否则只显示"在噪声内" |
| ini 里 `parallel` / `-np` 改了不生效 | **Router 的 CLI 覆盖 preset**（`preset.merge(base_preset)`） | 改启动器的 `-np`；用 `scripts/router_args_probe.ps1` 核实渲染结果 |
| 开了 `--moe-cache-mib` 反而慢 | 命中率/传输开销，且 16GB 卡上余量本就不够 | 回 `0`；先按 §5.7 三条前提判断，别再盲试 |
| 发图后服务直接消失，日志 `CUDA error: out of memory ... cuMemSetAccess` | 视觉模型没设 `--image-max-tokens`：图片 token = (宽/32)×(高/32)，一张 12MP 手机照片 ≈ 11,700 token | 设 `--image-max-tokens 1024 --image-min-tokens 1024`（Qwen-VL 最低要求就是 1024），任意分辨率都安全。量法见 [`scripts/vision_probe.py`](./scripts/vision_probe.py) / §3I |
| 视觉请求后显存余量突然少 ~250 MiB 且不释放 | 视觉图的 CUDA graph 缓存 | 预算按「视觉塔 1,108 MiB（权重 860 + 图缓存 248）」留，别按权重算 |
| `--spec-draft-n-ubatch` 调小没再省显存 | 已到地板（实测 64 → 14,976、32 → 14,958，差 18 MiB） | 停在 64；剩下只能减 ctx / 降 KV / 加 `n-cpu-moe` |
| MTP 开了但 decode 不快，甚至不如 n-max 小 | MoE 带宽受限时每多验一个草稿 token 就多一次 CPU 专家前向（Qwen3.6 Q8_K_XL 8K 工作点：1→53.1 / 2→57.4 / 3→56.1 / 4→55.4） | **Qwen3.6 MoE 取 `n-max 2`**、dense 3–4；**Qwen4 UD3.5 取 4**（12-31 b13810：mtp3 +7.2%@45K、mtp4 再 +5% 且 190K +12.2） |
| 配了 `--spec-type draft-dspark` 报缺草稿 / 完全不生效 | DSpark / DFlash / DFlash2 / Eagle3 / LiliCorr **都要配套 sidecar 草稿模型**；只有 `draft-mtp` 用模型自带预测头 | 查本地有没有配套草稿文件；没有就用 `draft-mtp`（§3I） |
| 空闲一段时间后第一个请求要等 20 多秒 | `--sleep-idle-seconds N` 到点卸载了子实例 | 正常（重载 ≈24 s）；不想等就调大 N 或设 `-1`，代价是常驻 RAM |
| 换 `--load-mode mmap` 后首字延迟暴涨 | mmap + `-ot`(n-cpu-moe) 会掉 **-73% prefill**（实测 897 → 242 t/s） | 只在极度缺内存时用；否则 `--load-mode none` + sleep-idle |
| 升级后同样请求给不出可见答案 | 新 build **思考更长**，384/512 输出上限被思考段吃光 | 客户端 `max_tokens ≥ 2048`；这是行为差异不是模型坏了 |
| 换新 build / 新驱动后「没变快」 | 2.2× 的前提是"显存能空出十几 GiB 专家缓存"，16GB 卡不成立；版本差实测 0–6.5% | 先做 §5.1 余量体检；别用加缓存/加并发去凑 |
| 长会话跑一段时间后**子实例直接消失**，日志 `CUDA error: out of memory` + `in function ggml_cuda_copy_tensor_n ... cudaStreamSynchronize`，Router 报 `exited with status -1073740791` | **不是显存不够，是主机提交（commit）越线**。llama.cpp 保存 slot 状态用钉住的主机页，走的是提交；默认预算 `--cache-ram 8192` + `--ctx-checkpoints 32×68 MiB ≈ 10.1 GiB`，远大于实际余量。`-1073740791`(0xC0000409) = fail-fast abort，**Router 不会自动重拉** | 先跑 [`scripts/commit_probe.py`](./scripts/commit_probe.py) 看提交余量；把 `--cache-ram 1024` + `--ctx-checkpoints 8`（预算降到 1.55 GiB）。**别去降 `n-cpu-moe`**（卸载专家反而更吃提交）。见 §5.8 |
| 显存明明还剩 1 GiB 多，服务却 OOM | 同上：OOM 的错误位置决定了它是不是显存问题 —— `ggml_cuda_copy_tensor_n` / `cudaStreamSynchronize` 是主机提交，`cuMemSetAccess` / `failed to allocate` 才是显存 | 按错误函数分流排查（§5.8 四条不变量第 4 条） |
| Qwen4 长会话衰减到 ~60 t/s | ① 上下文增长（45K→100K -13%）+ 缓存驱逐风暴（cache-ram 4096 被 3.4 GiB 条目挤爆，wall 400-500s）+ MTP 长上下文失效（mtp3 190K 零增益） | 冠军 n32+mtp4 = 85.6@190K（+43%）；定期 /compact；cache-ram 8192（治 TTFT，未实测）→ 指南 §3.8 |
| ini 手改后被「同步启动器」覆盖 | `models-config.ini` 是 `preset-overrides.json` 的生成物（update_launchers.py render），面板同步重渲染 | 改参数走 preset `params` + `tuning.measured_realctx` append（derive 保留现值）；用 `router_args_probe.ps1` 核实渲染结果 → §5.6 |
| `--cache-ram` 设成 0 后提交确实降了，但每轮都要等很久 | 0 = 关闭 prompt cache，同前缀下一步**整段重算**（实测 64,088 token × 76 s） | 回到 1024；长会话一条状态 ≈ 862 MiB，1024 刚好装得下 |
| `--ctx-checkpoints` 和 `--swa-checkpoints` 到底哪个生效 | **同一个选项的别名**（`-ctxcp, --ctx-checkpoints, --swa-checkpoints N`），Router 渲染时会选最后一个别名 | 两个都能写；ini 里看到哪个都等价，不用两处都改 |
| 有一堆小模型也报「主机侧预算偏大」 | 它们没设 `cache-ram`/检查点，吃的是**默认 8192/32 = 10.1 GiB** | 逐个设 1024/8（小模型一条会话状态只有几十 MiB，1024 绰绰有余）；用 `commit_probe.py --budget` 复核 |

**参考脚本编码现状说明（2026-08-05 修订）**：`references/assets/gemma4-menu-scripts.bat`、`qwen-scripts.bat`、`start-CPU-Toolcall-Launcher.bat` 已统一为 **UTF-8 + 全英文（纯 ASCII）+ 无 chcp**，任意 Windows cmd 可直接运行无乱码（方案 B）。实测教训：UTF-8 中文注释 + `chcp 65001` 的混合脚本在中文 Windows cmd 下会被 GBK 误解析导致命令错乱（如 `llama-server.exe` 被截断成 `erver.exe` 报错），因此参考脚本不再使用中文。用户自建脚本若需中文界面，请用方案 A（GBK 编码 + 删 chcp + 去 emoji）。

## 八、Version Upgrade Notes（版本升级说明）

| 目标版本 | 恢复/调整的参数 | 说明 |
|---------|---------------|------|
| b10070+ | `--verbose-prefill` | 验证 MTP Prefill 生效 |
| b10070+ | `--defrag-thresh 0.1` | ⚠️ 新 build（b101xx+）已废弃为 `--defrag-thold (DEPRECATED)`，KV 碎片改由内建管理，可不加 |
| 迁移到 `--draft-*` 命名 | 见下方「spec→draft 映射表」 | 参考脚本默认按 b10056 `--spec-*` 编写；新版 build 检测到 `--draft-*` 后按映射表切换 |
| b10158+ | `--jinja` / `--tools all` | 工具调用内置功能；`--tools all` 需配合 `--jinja` |
| **b12274** | `-ctk/-ctv f8_e4m3`（FP8 KV） | FP8 是 **KV 格式**，不是专家缓存、也不是 NVFP4。与 q8_0 需单独对照（显存 / 长上下文检索 / 质量），**不要与升级同期改** |
| **b12359 / v1.0.0** | 无需改 ini，**整套替换二进制**即可 | 含 OCP FP8、专家缓存 CPU share / LRFU 替换、服务端与 UI 改动。实测**收益 0–6.5%**（短请求 +6.5%、12.9K prefill 持平、decode +1.5~3%）；新版**思考更长** ⇒ 客户端 `max_tokens ≥ 2048`。Router 模式读旧 ini 端到端通过 |

#### spec→draft 参数映射表（build 迁移到 `--draft-*` 命名时）

| 当前（b10056 `--spec-*`） | 新版（`--draft-*`） | 说明 |
|---|---|---|
| `--spec-type draft-mtp` | `--draft-type mtp` | 投机解码类型 |
| `--spec-draft-n-max N` | `--draft-mtp-n N` | 最大预测 token 数 |
| `--gpu-layers-draft L` | `--draft-mtp-ngl L` | Draft 层数 |
| `--model-draft <path>` | `--draft-model <path>` | 外挂 Draft 模型 |

> 迁移后用 `llama-server.exe --help` 验证新参数存在（Step 1 指纹检测），并在日志确认 `draft acceptance` 健康。

#### 升级验收（3 条 + 回滚条件）

| # | 检查 | 期望 |
|---|---|---|
| 1 | `curl http://127.0.0.1:<port>/health` | `{"status":"ok"}` |
| 2 | 一次小请求（`max_tokens ≥ 2048`，要求输出 `FINAL: <n>`） | 有**可见**答案且正确 |
| 3 | 一次 ~12K 上下文请求 | prefill 与升级前同量级（本机参考 1600–1700 t/s），答案正确 |

**回滚条件**（任一即回滚整套备份）：可见答案变空/被思考吃光、prefill 掉 >15%、
启动日志出现新警告、显存余量比升级前低 >500 MiB、CUDA error / 系统级不稳定。

> 完整流程（fit 判决行判读、三档余量判定、交错 A/B 协议、必先排除的三个混淆）→
> [`references/guides/version-upgrade-and-vram-budget.md`](./references/guides/version-upgrade-and-vram-budget.md)

## 九、Verification Checklist（验证清单）

部署完成后，Agent 自动校验以下各项：

- [ ] **ctx 数值验证**：日志 `n_ctx_slot = <目标值>`（128K→`131072` / 64K→`65536` / 32K→`32768`）
- [ ] **推理速度**：`tg ≥ 60 t/s`（12B 标准）/ `tg ≥ 85 t/s`（12B QAT 128K）/ `tg ≥ 1500 t/s prompt`（26B）
- [ ] **MTP 健康**：`draft acceptance > 0.5`（如适用）
- [ ] **WSL2 连通**：`curl http://<宿主机IP>:<port>/health` → `{"status":"ok"}`
- [ ] **安全配置**：无 API Key → `401`；跨域仅允许配置来源
- [ ] **工具调用**：Phase 1 探测 + Phase 2 两轮工具循环（如适用；Phi-4-mini 预期不支持）
- [ ] **脚本可启动**：双击 .bat 不闪退（中文 Windows 注意编码，见 Troubleshooting）
- [ ] **CPU 模式**：`-ngl 0` 时 `nvidia-smi` 无 llama 进程（确认不占 GPU）
- [ ] **显存富余**（MoE 大 ctx 必备）：启动日志 `will leave X >= Y MiB`，且 `X − Y ≥ 800 MiB`
- [ ] **视觉图片上限**（有 mmproj 时必查）：子实例 argv 里有 `--image-max-tokens`；发一张 **2048×2048** 能正常返回（不设上限时这一档会 `CUDA OOM` 打死服务）
- [ ] **投机解码的草稿批**：`--spec-type draft-mtp` 时同时有 `--spec-draft-n-ubatch`（默认跟主 ubatch，实测省 556 MiB）
- [ ] **Router 级参数只出现在 bat 里**：`.bat` 有 `--sleep-idle-seconds` / `--models-max` 等，而 ini **没有**同名键；
      反过来 **`load-mode` 必须在 `[*]`、且绝不出现在 Router CLI**（两处都写 = 至少一处是死参数）
- [ ] **改 bat 后重启并核实**：`router_args_probe.ps1` 显示的子实例包含新值（不是"文件里有"就算）
- [ ] **前缀缓存**：同一上下文第二轮 `cached_tokens ≈ prompt_tokens`，`prompt eval time` 显著下降
- [ ] **主机提交余量**（MoE 大 ctx + 长会话必备）：`commit_probe.py` 报余量 **≥ 2.5 GiB**，
      且该条目的 `cache-ram / ctx-checkpoints` 合计 ≤ 2.5 GiB（默认 8192/32 = 10.1 GiB 属越线）
- [ ] **错误分流口径已对齐**：`ggml_cuda_copy_tensor_n` / `cudaStreamSynchronize` ⇒ 查提交；
      `cuMemSetAccess` / `failed to allocate` ⇒ 查显存（见 §5.8）
- [ ] **401 来源可定位**：`auth_diag_proxy.py --scan <log>` 能列出 unauthorized 时间线；
      需要 IP 时用 `--port 8092` 起代理复现，按来源汇总里没有「外网」误报
- [ ] **key 无字面副本**：`rotate_api_key.py --check` 返回 0（live 文件 0 处旧 key 字面量）
- [ ] **key 不在命令行上**：子实例用 `--api-key-file`，`Get-CimInstance Win32_Process` 里看不到 `sk-...`
- [ ] **key 文件只对本人 + SYSTEM 可读**：`icacls` 输出无 `(I)` 继承标记；否则 `rotate_api_key.py --harden`

## 十、技能版本维护 SOP（2026-08-29 新增）

每次对技能内容做实质改动后，按序执行并勾选：

- [ ] 1. 更新 SKILL.md 头部版本行（`**版本**: vX.Y`）、llama.cpp 版本区间与更新日期/一句话摘要
- [ ] 2. 在 `CHANGELOG.md` 顶部追加版本条目（Added/Changed/Fixed 三段）
- [ ] 3. 同步 `.agents` 部署副本 —— **只同步技能载荷**：`SKILL.md`、`CHANGELOG.md`、`README.md`、
       `LICENSE`、`references/`、`scripts/`（见 `references/INDEX.md` §7「发布边界」）
- [ ] 4. **同步插件随包载荷**：把改动过的载荷文件复制到 `plugin/packages/llamacpp/skill/`（逐字节一致），
       在 `plugin/` 下运行 `node tools/check-workspace.mjs`（W010 无本机绝对路径 + W012 逐字节校验）
   （2026-12-31 注：本仓库（dsh-llamacpp 私有融合版）无 `plugin/` 子树；第 4/5/7 步在公开仓库
   `<plugin-repo>/plugin/packages/llamacpp/skill/` 执行（`<plugin-repo>` = 公开技能仓库根，见 INDEX §5B）。
   载荷共四份副本：公开仓库根 / 公开仓库 plugin/skill / `dsh-llamacpp\skill` / `.agents`，须逐字节一致）
- [ ] 5. **验证插件侧**：`pnpm -r test`、`node tools/cleanroom-smoke.mjs`；需要发布时
       `node tools/pack-release.mjs --out <dir>` 生成三包 tarball 与 `release-manifest.json`；
       版本矩阵见 `plugin/packages/llamacpp/README.md`（`skillVersion` 取本文件头部）
- [ ] 6. **确认没有维护者本地材料混进公开仓库** —— 开发过程材料（`.dev-notes/`）、一次性维护脚本与
  内部 provenance 记录均**既不同步也不提交**；提交前看清暂存集，并按 §6D 拆主题提交
- [ ] 7. 更新 `plugin/README.md` / `plugin/README.zh.md` 等双语文档中受影响的说明（独立 Web UI 入口、
   DSH 安装、隐私、迁移、开发指南）
- [ ] 8. 记录 one-line reason（可选写入 repo memory）
- [ ] 9. **验证副本逐字节一致**（载荷范围）；若新文档引入了本机绝对路径，先改占位符再同步

> ⚠️ **禁止**往技能载荷里写本机绝对路径（`D:\...`）。技能要能「换一台机器照样跑」——
> 部署侧路径一律用 `<llama-cpp-dir>` / `<models-dir>` 这类占位符。

---

**Skill End**
Agent 执行完成后应输出《部署验证报告》，包含以上各项指标及模型加载状态。
