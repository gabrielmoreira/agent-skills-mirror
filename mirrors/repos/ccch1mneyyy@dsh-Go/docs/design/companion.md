# 伙伴小屋（Live2D 陪伴、记忆、适配、通知与悬浮态）

职责：定义伙伴小屋全屏 Live2D 陪伴模式、AI 模型参数适配、日常养成与主动节奏、手机本地持久记忆、Android 通知留意及同窗口悬浮伙伴的核心架构与不变量。邻里社交与串门协议见 [companion-social.md](companion-social.md)；3D 鲸屿微缩盒庭见 [whale-island.md](whale-island.md)；看屏台词入主机会话边界见 [../maintenance/runtime-invariants.md](../maintenance/runtime-invariants.md)。

## 核心入口路径

| 模块 | 路径 |
|---|---|
| 领域状态、包管理、记忆、适配 | `app/lib/companion/`（`companion_state.dart`, `companion_pack.dart`, `companion_adapt.dart`, `companion_memory.dart`, `companion_memory_worker.dart`, `companion_light.dart`） |
| 页面与 Live2D 舞台 | `app/lib/ui/companion/`（`companion_page.dart`, `companion_stage.dart`, `companion_notices_page.dart`）、`app/assets/companion/stage.js` |
| 本地记忆 SQLite 规则与存储 | `packages/dsh_client/lib/src/companion_memory_{rules,store}.dart`、`packages/dsh_client/lib/src/companion_api.dart` |
| 桥接与打包工具 | `runtime/bridge/dsh-go-bridge/lib/companion/`、`tooling/companion/build-pack.mjs`、`tooling/companion_pack.py`、`app/assets/companion/notice_triage.md` |
| 替你在蜂巢里传话 | `app/lib/companion/companion_hive{,_news,_tools}.dart`、`companion_agent_telling.dart`，界面 `app/lib/ui/companion/companion_hive_{card,helpers}.dart` |
| 悬浮窗与 Android 原生服务 | `app/android/.../companion/`、`app/lib/ui/pets/overlay_settings_tile.dart` |

## 1. 舞台、包安全与双对话模式

- **数据与代码隔离**：Live2D Cubism Core 专有运行库不入仓库/APK，按固定摘要校验随素材包加载；角色目录只收数据文件（`character.json` / `.moc3` / 贴图 / 表情 / 动作），禁止在 WebView 中执行第三方脚本。
- **规则层优先**：眨眼、视线弹簧、呼吸、闲置漂移、昼夜光影、触摸反应（摸头/连戳/摇晃/双指缩放）全由 `stage.js` 规则层逐帧驱动，不消耗 token。
- **舞台加载**：小屋可见时，首载和 WebGL 恢复等待 40 秒。低 GPU 档位在运行库、模型、渲染器与单张纹理就绪后分别刷新等待时间。上下文丢失后由重载页面接管，旧页面不能再报就绪。离屏封面仍用固定超时。
- **双对话模式**：
  - **轻量**：手机直连模型，不启引擎不连主机，记录仅存本机。默认 DeepSeek；也可换成本机渠道里的模型或手填的 OpenAI / Anthropic 兼容服务（`companion_mind.dart` 是选择，`companion_openai_wire.dart` 是 Chat Completions 的收发转换）。人设、记忆和工具不随模型变。
  - **完整**：复用当前主机普通会话 + `dsh-go-companion-full` 预设，拥有主机工具与手机操控能力（仍走原屏幕审批）。本机引擎按预设识别完整伙伴，在切换本段会话模型与思考深度时跳过工作默认值的自动保存。
- **养成与日常不惩罚缺席**：潮水物件最多滞留 7 样、超出自动入收藏册；离开后按离线时长生成生活故事供回来讲述；主动开口受「她多主动」配额与夜间静音窗口约束。

## 2. AI 模型参数适配（`companion_adapt.dart`）

- **两层分离**：确定性体检（`probe`：加载能力、moc3 版本、图元/蒙版/贴图开销、参数/部件/表情/动作清单）回答「能不能用」；用户 AI 仅输出数据映射表（`ruleAliases` / `adapter` 写入 `character.json`），**严禁生成脚本**。
- **闭环验收**：App 套用适配表并自动体检校验，失败则把检查结果回传 AI 重试（最多 3 轮）；适配表按 `.moc3` SHA-256 指纹缓存复用。

## 3. 手机本地持久记忆（`companion_memory_*`）

- **唯一库在手机**：轻量与完整模式共用同一本机 SQLite 记忆库，换主机或离线时仍可查看、编辑与遗忘；页面仅展示自然短句与「改一改 / 忘掉」。
- **记忆不等于授权**：记住偏好/地址绝不转化为工具自动放行；所有外部操作仍遵守当次委托与真实审批。
- **幂等与时间锚点**：按逻辑 ID、首次序号、UTC 时刻与当时时区偏移落盘（避免重发重复或跨日偏移）；旧库迁移不复活已忘条目；单次物理请求的用量归属不重复计账。

## 4. 主动留意通知（Android 专属）

- `NotificationListenerService` 默认禁用；设置页仅在 `operatingSystemProvider == 'android'` 展示，按 App 分三档：**不看（默认） / 看一眼（判完即忘） / 会记住（作为 7 天淡出近况记入记忆）**。
- 过滤 ongoing/播放器/来电/闹钟/导航/前台服务类通知；原文仅驻内存收件箱（≤200 条），按单 App ≤8 条 / 20s 批处理并用不可信标记包裹送模型判定（`app/assets/companion/notice_triage.md`），用完即丢。
- **绝不绕过确认自动回复**：不用 Android 通知快捷回复，代回必须先给用户看完整草稿并经手机操控确认。

## 5. 悬浮伙伴（宠物窗口的第二种画法）

- 复用同一 Android 桌宠悬浮窗与本地服务，切换展示 Live2D 角色；复用宠物状态映射表（`idle→calm`、`thinking→confused/tilt`、`working/juggling/sweeping→calm/nodSmall`、`attention→happy/nod`、`notification→worried/lookUp`、`error→sad/shake`、`sleeping→sleepy/yawn`、`waking→calm/stretch`）。
- 舞台命令：变淡时 `dim`（降到每秒 12 帧，不暂停）；贴边缩进去时 `edge {side, peek}`，她把头和肩靠在那条边上，探头时转过来朝屏幕看。规则见 [pets.md](pets.md) §2.7 的交互表。
- **App 外和她说话**（`CompanionTalk.kt`）：点她或点她的气泡，对话从那句话原地展开，没有面板：她的话在她那一侧，对方的话在另一侧，下面一条输入框，空着按住说话，有字就是发送。底边是固定的一边，话多了只往上长；键盘起来时对话和她一起升到键盘上方。先只露出正在聊的这几句，往上拉才展开更早的，较早的看屏吐槽标出在哪儿、几点说的。点别处、再点她或返回键收起，没发出的字留作草稿；常驻时连点两下她去小屋，显示像素宠物时连点两下仍打开工作对话。窗口用 `IslandStage` 铺满屏幕，只有气泡和输入框接触摸，其余照常落到下面的 App。
- **接得上、记得住**：看屏吐槽在显示时就写进她的对话，连同当时看到的内容；对方从悬浮窗回话时，这两样都在请求里。聊着的时候 `companionLineVisible` 为真，看屏先停下，已经在路上的吐槽也不插进来。被接话的吐槽和后面聊开的内容一起交给记忆整理，可以记成共同回忆（受「看屏时的事也记住」控制）。

## 6. 替你在蜂巢里传话

蜂巢见 [agent-hive.md](agent-hive.md)。她是人的代表，不是 Agent 们的上司：能开群、传话、盯进度，权限不比人当时给的多。

- **五个工具**（两种模式都有，只在人说了话的那一轮里）：`hive_look`、`hive_start`、`hive_say`、`hive_answer`、`hive_stop`。完整模式下仍由手机执行，主机的 `prompt-context` 回了 `hive: true` 才给。
- **代码里的界限**：没有批准操作或改设置的工具；`hive_answer` 只认人说话开始的那一轮；群里的内容按外部资料标记；记忆、日记、关系不会自动带进群。
- **她只听四件事**：有任务等人决定、有成员等允许、停住或做不下去、全做完。由 App 已有的群记录按固定规则算出来（`companion_hive_news.dart`），不花模型额度。每件事有自己的键，只说一次，重启 App 也不重复。
- **什么时候说**：小屋开着就在小屋说，常驻时用悬浮气泡或通知。夜里、「她多主动」选了安静、人正看着那个群时不说；没说出口的留着，等到合适的时候，或在人下一次跟她说话时由她带上。不占她每天主动开口的次数。
- **怎么说**：一轮不带工具的短请求，用她的人设；模型连不上就用固定的一句话。
- **卡片**：`hive_start` 开的群在她那句话下面成为一张卡，状态随记录变；有选项时点一下就是回答。

## 最小验证命令

```bash
(cd app && flutter test test/companion/)
(cd packages/dsh_client && dart test test/companion_memory_*_test.dart)
```
