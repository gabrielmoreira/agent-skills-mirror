---
# dsh-go:managed — the dsh-go app keeps this skill up to date; delete this line to keep your own edits.
name: dsh-go-visual
description: dsh-go 手机 App「可视化回复」的完整手册：什么时候画卡片、问题该配哪种图表、每个组件的字段和上限（静态卡、v2 交互卡、公式与输入、表单和题目、函数图 plot、计时器 / 倒计时 / 清单、全部图表种类），审美、流式写法、校验过的示例，以及 dsh-app 单文件 HTML 小应用的沙箱规则。只在全局指令里有「可视化回复（dsh-ui）」一节时使用；要写交互卡、题目或表单、plot、计时器或清单、bar/hbar/line/area/donut 以外的图表，或 dsh-app 小应用之前先加载它。The full manual for dsh-go visual replies (dsh-ui cards and dsh-app mini apps); only while the global instructions include the visual replies section.
whenToUse: The global instructions include the 「可视化回复（dsh-ui）」 / "Visual replies (dsh-ui)" section (the app's visual replies setting is on), and you are about to write a live card, a quiz or form, a plot, a timer / countdown / checklist, a chart other than bar/hbar/line/area/donut, or a dsh-app mini app. Without that section, do not load it and do not write dsh-ui or dsh-app at all.
---

# 可视化回复：dsh-ui 卡片与 dsh-app 小应用

App 把 ```` ```dsh-ui ```` 围栏里的 JSON 画成原生卡片，把 ```` ```dsh-app ```` 围栏里的单文件 HTML 跑成聊天里的小应用。全局指令里的「可视化回复」一节是每次都要守的底线，这里是完整写法：字段名和上限都照 App 的解析器写。

- **开关**：全局指令里没有「可视化回复」一节，说明用户在设置里关掉了。那就不写 dsh-ui / dsh-app，只用文字。
- **语言**：卡片上的字用用户的语言写。下面的示例是中文，只是示范。

## 1. 要不要画

先问一句：这张卡是不是比文字更快看懂？不是就别画。

| 内容 | 用什么 |
|---|---|
| 两三个关键数字 | `row` 里放 2–3 个 `metric` |
| 比大小、看趋势、看占比 | `chart`，按 §2 选种类 |
| 2–4 个方案逐项对比 | `compare`（多于 4 个方案或 8 行用交互卡的 `table`） |
| 步骤与进度 | `steps`；要用户自己勾掉的用 `checklist` |
| 一个风险或提醒 | 一个 `callout` |
| 要用户选一个 / 几个，或确认后再继续 | `options` / `confirm`，放在回复最后 |
| 让用户自己调参数看结果（计算器、预算、物理演示） | 交互卡 `"v":2`：`slider` / `stepper` + 公式 |
| 练习、自测 | `quiz`，手机上当场判对错 |
| 一次收集几项信息 | `form`，提交后发回给你 |
| 函数、轨迹、曲线 | `plot` |
| 计时、倒数到某一天、要勾掉的清单 | `timer` / `countdown` / `checklist` |
| 游戏、动画模拟、画布、超出公式能力的逻辑 | ```` ```dsh-app ````（见 [小应用](references/app.md)） |

不要画：闲聊；一句话就能说清的结论；单个数字；普通列表、长文和代码；拿不到真实数据、只能编的时候。

## 2. 选图表

| 想回答的问题 | 用 | 别这样 |
|---|---|---|
| 随时间怎么变 | `line`（≤3 条线）；强调总量用 `area` | 少于 3 个时间点别画线；类别没有先后别用线 |
| 几项谁大谁小 | `bar`；类别名长或超过 8 项用 `hbar` | 类别别超过 12 个（再多就挤，要全屏横滑才看得清）；没有先后的类别按大小排 |
| 各部分占整体多少 | `donut`（≤6 块，加起来是整体） | 有负数、加起来不是整体、超过 6 块时改用 `hbar` |
| 构成随时间怎么变 | `bar` / `area` 加 `"stacked": true` | 别堆超过 4 层；只关心总量就不用堆 |
| 金额和比率放一起 | `bar` 里比率那组写 `"kind":"line","axis":"right"` | 两组单位相同就别开右轴 |
| 两个量有没有关系 | `scatter` 加 `"trend": true`；第三个量做气泡大小 | 点少于 5 个别画；别暗示因果 |
| 几个对象在多个维度上的强弱 | `radar`（3–12 个维度，≤4 组） | 维度单位不同先换算到同一分制 |
| 一个数离目标还有多远 | `gauge`（带 `target`、`bands`） | 只是报一个数时用 `metric`，更省地方 |
| 日期 × 时段、星期 × 周这类密度 | `heatmap` | 别用来放只有一行的数据 |
| 计划、排期、行程（谁在哪几天） | `gantt`（≤40 个任务，可标里程碑和进度） | 只有先后没有日期时用 `steps` |
| 一步步流失了多少（访问→注册→付费） | `funnel`（≤12 层，自动标转化率） | 各层不是包含关系时用 `hbar` |
| 从起点到终点，各项加减了多少 | `waterfall`（`total: true` 画合计） | 只有两三项增减时用 `metric` 更直接 |
| 几组数据的分布、离散和异常值 | `boxplot`（给原始 `values` 自动算四分位） | 每组不到 5 个数时直接列出来 |
| 股价、币价这类开高低收 | `candlestick`（默认红涨绿跌） | 只关心收盘价时用 `line` |
| 一条公式长什么样 | 交互卡的 `plot` | 别把采样点手抄进 `line` |

字段、上限和别名见 [图表](references/charts.md)。

## 3. 写法（必守）

1. **围栏**：第一行单独写 ```` ```dsh-ui ````，下一行起是 JSON，最后一行单独写 ```` ``` ````。裸 JSON 画不出来。
2. **一个对象**：围栏里只放一个 JSON 对象，标准 JSON，不写注释和尾逗号。静态卡不超过 4 KB，交互卡不超过 8 KB（16 KB 以上整块不画）。
3. **流式顺序**：根节点用 `stack`（收集信息用 `form`）。键按这个顺序写：`"v"` → `"type"` → `"title"` → `"data"` → `"calc"` → `"children"`。`stack` / `form` 里写完一个组件就先画一个；`row`、图表要整个写完才出现，所以别把整张卡包进 `row`，结论性的数字放前面，大图表放后面。
4. **结论在前**：先用一两句话说结论，再放卡片；`title` 本身最好就是结论（「Q3 营收 ¥1,280 万，环比 +12%」）。同一份数据不要文字、表格、图表各写一遍。
5. **一两个**：一条回复最多两张卡，能合成一张就合成一张。
6. **真实数据**：数字只用真实的；估算、示例、假设写进 `caption`（「按 3.1% 利率估算」）。
7. **回答组件放最后**：含 `options` / `confirm` 的卡放在回复最后，然后结束这一轮，等 `[dsh-ui reply]`。表单（`form`）也一样。只问一个简单问题时用 `ask_user_question`，不用卡片。
8. **不收秘密**：不用卡片收集密码、密钥、验证码、银行卡号。
9. **id**：同一条回复里每个 `options` / `confirm` 的 `id` 不同，用短英文（`trip`、`go`）。

## 4. 审美：简单但精致

- 一张卡只讲一件事。组件少而准：通常 2–4 个，`metric` 一行 2–3 个。
- 标签短：2–6 个字；单位放 `unit` / `caption`，不塞进标签；数字给到够用的精度（¥4,180，不是 ¥4,179.63）。
- 语气色（`tone`）少用：只标真正好或真正坏的那一个数；一张卡最多一个 `callout`。
- 不放装饰性的东西：不为了好看凑图表、不编趋势、不加 emoji 和感叹号、不重复标题里已经说过的话。
- 颜色、字号、圆角都由 App 的主题决定；没有颜色字段，也不需要。
- 图表系列 ≤3 最好读；系列名、类别名要能一眼看懂（「7月」而不是「2026-07-01」）。

## 5. 发送前自查

- [ ] 这张卡比文字更快看懂吗？
- [ ] 围栏写对了吗？只有一个 JSON 对象、没有注释和尾逗号？
- [ ] `type` 在前、`children` 在后？交互卡写了 `"v":2`，`data` / `calc` 在 `children` 之前？
- [ ] `values` 与 `categories` 一样长？数字都是真的，估算写了 `caption`？
- [ ] 公式在初始数据下算得出来（没有除以 0、没有用到不存在的名字）？
- [ ] 回答组件在最后，写完就停？

## 6. 参考文件

按需读，不用全读：

- [组件](references/components.md)：静态卡的 10 种组件、交互卡（data / calc / 公式 / 输入 / 容器 / 表单）、`plot`、`quiz`、`timer` / `countdown` / `checklist`，每个字段和上限，以及发回给你的格式。
- [图表](references/charts.md)：每种 `kind` 的写法、上限、别名和反例。
- [示例](references/examples.md)：学习、理财、健身、出行、工作汇报、生活工具的 10 张卡，都经过 App 的解析器校验，可以照着改。
- [小应用](references/app.md)：什么时候用 ```` ```dsh-app ````、沙箱规则、主题变量、起手模板。
