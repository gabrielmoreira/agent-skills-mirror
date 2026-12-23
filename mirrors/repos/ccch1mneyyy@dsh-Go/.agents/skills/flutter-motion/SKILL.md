---
name: flutter-motion
description: "Design, implement, and review Flutter animations and micro-interactions in dsh-Go. Use when adding or tuning transitions, springs, gesture feedback, streaming motion, blur/shimmer/scramble/toolbar primitives, or auditing UI motion for restraint, interruptibility, accessibility, and performance."
---

# dsh-Go Flutter 动效设计与审查规范

目标：**克制、安静、短促、跟手、不抢戏**。动效只用于交代空间关系与状态反馈，不为动而动。本规范整合 `docs/design/polish-guide.md` §2、`docs/design/libraries-fx.md` 与 `app/lib/ui/theme/motion.dart` 契约，作为本仓库编写与审查 Flutter 动效的统一标准。

## 1. 频次决策（先问每天触发多少次）

| 使用频次 | 典型场景 | 动效策略 |
|---|---|---|
| 高频重复（100+ 次/天） | 快捷键、命令面板、输入框打字、高频开关切换 | 零动画或直接切换；绝不让人等动效播完 |
| 常规高频操作 | 按压反馈、图标切换、复制成功对勾、微弱徽章变化 | ≤ 160ms（`AppMotion.press` 90ms / `quick` 160ms） |
| 偶发结构变化 | 折叠展开、列表首显、下拉/弹出工具栏、主题配色切换 | 标准档 240–280ms（常规 UI 封顶 300ms） |
| 罕见 / 页面级转场 | 底部弹层、二级页推入、引导步骤、卡片展开成页面 | 例外封顶（见 §2）；仅在灵动档与罕见关键节点加轻微弹性点缀 |

- **退场快于进场**：进场用 `AppMotion.enter`（`emphasizedDecelerate`，快出慢停），退场用 `AppMotion.exit`（`emphasizedAccelerate`，慢起快走，时长减一档）；跟手后的长尾滑行用 `AppMotion.glide`（`Cubic(0.32, 0.72, 0.0, 1.0)`）；折叠展开用 `AppMotion.collapseCurve`（`Curves.easeInOutCubic`）。

## 2. 时长预算与 Token 速查（`app/lib/ui/theme/motion.dart`）

一律通过 `AppMotion.of(context, duration)` 取时长；系统或应用内关闭动画时自动归零。

| Token | 时长 | 用途 |
|---|---|---|
| `AppMotion.press` | 90ms | 按压缩放（`pressScale = 0.97`）、水波起始与最短停留 |
| `AppMotion.glassIn` | 120ms | 弹层停稳后模糊透出 |
| `AppMotion.quick` | 160ms | 淡入淡出、图标交叉切换、工具栏退场、复制对勾切换 |
| `AppMotion.standard` | 240ms | 小块展开收起、列表项进出、数值/短文本切换、配色交叉淡变 |
| `AppMotion.collapse` | 280ms | 思考块 / 工具行等大块高度折叠展开 |
| `AppMotion.page` / `push` | 300ms | 页面级步骤切换、标准二级页水平推入推出 |
| `AppMotion.emphasized` | 340ms | 胶囊变形（顶栏展开、模型选择）、抽屉落位（例外封顶） |
| `AppMotion.pushFluid` | 360ms | 灵动档卡片展开成页面（走得更远） |
| `AppMotion.sheetIn` / `sheetOut` | 380ms / 260ms | 底部弹层进（`sheetRise`）与出（`sheetFall`） |
| `AppMotion.slow` | 480ms | 安装步骤等低频大过场 |
| `AppMotion.breath` | 2400ms | 环境呼吸（进度光晕、连接状态点），慢到不打扰 |
| `AppMotion.stagger` | 30ms × ≤ 8 项 | 仅列表**首次出现**错开（`staggerLimit = 8`，`rise = 8.0dp`），不阻塞点击 |

## 3. 弹簧物理与开关门控

### 标准档 vs 灵动档（`AppMotion.fluid(context)`）

- **标准档（零回弹）**：使用临界阻尼弹簧 `pressSpring`（150ms）、`layoutSpring`（350ms）、`sheetSpring`（500ms）；仅甩出抽屉 `flingSpring`（500ms, bounce 0.15）保留一点惯性活气。
- **灵动档（`AppMotion.fluid`）**：
  - 只加便宜效果（位移、缩放、按压光晕）；不加实时模糊、持续离屏层或循环装饰动画。
  - 带回弹弹簧（`releaseSpring` 0.45 / `popSpring` 0.2 / `thumbSpring` 0.15 / `riseSpring` 0.18）**只允许喂给位移与缩放**。
  - 曲线版 `SpringCurve`（`popCurve` / `thumbCurve` / `riseCurve`）回弹时会超过 `1.0`，**严禁喂给透明度（`Opacity` / `FadeTransition`）**；透明度必须单独走单调缓动（如 `AppMotion.enter` / `std`）。
  - 跟手手势松手后的落位必须用 `AppMotion.settle(spring, from, to, velocity, landing: ...)` 接住手指速度；落点可见时传 `landing: true` 封顶初速度防止零回弹弹簧越界。

### 精细动效门控（设置 → 性能 → 动效细节）

所有子开关均自动受 `AppMotion.reduced(context)` 门控（系统「移除动画」或应用内关闭动效时一律为 `false`）：

- `AppMotion.progressiveBlur(context)`：渐进边缘模糊（额外受 `DshSurfaces.blurEnabled` 与 `MediaQuery.highContrast` 门控；默认跟随 `!light`）。
- `AppMotion.textShimmer(context)`：思考与执行状态文字扫光（默认跟随 `!light`）。
- `AppMotion.textScramble(context)`：短标题/状态切换字符解码出场（**默认关闭**，保留原 `FluidTextSwap` / 静止标题，绝不碰长正文流式输出）。
- `AppMotion.dynamicToolbar(context)`：弹出工具栏与锚点展开条弹簧过渡（默认跟随 `!light`）。

## 4. 可打断性与布局稳定

- **全程可打断**：手势与高频切换使用 `AnimationController` + `SpringSimulation`（`AppMotion.settle`）或隐式过渡（`AnimatedScale`、`AnimatedPositioned`、`AnimatedSwitcher`、`SmoothSize`）；禁止不可打断的固定关键帧序列阻塞用户下一次操作。
- **多指保护与速度接管**：拖动控件时忽略次要指针，松手立刻将当前位置与指针速度交给弹簧仿真。
- **零布局抖动**：
  - 高度/宽度变化用 `ExpandReveal` 或 `SmoothSize`（自动规避 `AnimatedSize` 在 `Duration.zero` 下的断言）；
  - 字符解码（`TextScramble`）采用底层 `Opacity(0)` 锁定目标包围盒 + 上层 `Positioned.fill` 绘制，动画期容器宽高 0px 跳动。

## 5. 通用动效原语与 FX 约束

优先复用 `app/lib/ui/common/` 既有原语，不重复造轮子：

- 边缘与材质：`ProgressiveBlur`、`BackdropVeil`、`TopFade`、`HorizontalEdgeFade`、`ScrollEdgeFade`。
- 文本与状态：`TextShimmer`（长驻状态优先 `exclusive: true` 保证同屏只扫一条）、`TextScramble`、`FluidTextSwap`、`RollingCount`、`DrawnCheck`、`QuietArc`。
- 工具栏与展开：`DynamicToolbar`、`ExpandableToolbar`、`ExpandReveal`、`SmoothSize`、`RowExpandArrow`、`Pressable`、`HoldLift`。
- **FX 特效克制规则（`docs/design/libraries-fx.md`）**：
  - 等待 < 2 秒不加特效；≥ 2 秒放思考光球配文字；> 3 秒才给工作中的元素加边框流光。
  - 单一区域至多 1 种特效；同一元素与相邻元素不叠加两种特效。
  - 液态金属每页至多 1 处；默认取主题色（严禁硬编码裸十六进制色值）。

## 6. 硬性禁止项

1. **禁止 `scale(0)` 入场**：缩放进场起点不低于 `0.90–0.97`，配合透明度淡入。
2. **禁止 UI 进场使用 `easeIn`**：进场迟钝显得卡顿，必须使用减速曲线或弹簧。
3. **禁止在标准档或透明度上使用回弹**：`SpringCurve` 超出 `[0, 1]` 会触发断言或闪白。
4. **禁止逐帧驱动重布局**：高频帧动画优先 `Transform`、`Opacity`、`CustomPaint` 并用 `RepaintBoundary` 隔离重绘。
5. **禁止硬编码图标与裸色**：图标一律经 `AppIcons.<角色>`（禁止直接写 `Icons.*`），颜色一律从 `Theme` / `DshSurfaces` / `DshColors` 取色。
6. **禁止无静止态的循环动画**：`AppMotion.reduced(context)` 为 true 时必须停止 `Ticker` 与 `Timer`，停在可读静止帧，不得持续调度帧。
7. **禁止在聊天列表及其内部滚动区使用 `AppMotion.scrollPhysics`**：`BouncingScrollPhysics` 会吞掉 `OverscrollNotification`，导致 `OverscrollForwarder` 失效。
8. **禁止在流式正文与思考窗口叠加花哨特效**：正文保持 `MarkdownBody.reveal`，思考窗口保持 `ThinkingTicker`，不加逐字弹跳、模糊、乱序或庆祝动画。

## 7. 验证清单

改动动效后，按以下清单逐项核验：

- [ ] **无障碍与降级**：`MediaQuery.disableAnimations = true` 或关闭对应 `AppMotion.*` 开关时，所有时长归零、循环动画停在静止帧、`ProgressiveBlur` 零 `BackdropFilter`、`TextShimmer` 退化为纯 `Text`、无残留 `Timer` 或待调度帧。
- [ ] **树结构稳定**：标准档与灵动档 Widget 树结构一致或合理隔离，切换档位不丢子树状态；`SmoothSize` 在 `Duration.zero` 下无 `RenderAnimatedSize` 断言。
- [ ] **渲染隔离**：连续动画包裹在 `RepaintBoundary` 与 `AnimatedBuilder(child: ...)` 内，静态子树不随每帧重建。
- [ ] **视觉与几何**：关键对称布局补充几何测试，改过的页面核对浅/深色 golden；涉及着色器、模糊、触感或高刷的改动记录真机验证状态（Impeller / GLES / OHOS）。
