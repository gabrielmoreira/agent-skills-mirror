# 无限画板架构、scene.json 规范与无损渲染

## 1. 数据与呈现解耦

目标产出目录采用「原始素材 + 声明式场景 + 零依赖前端 + 离线渲染器」四层结构：

```text
output/
├── full/<page-id>.jpg          # 各页完整纵向原图（默认 720px 宽，不截断高度）
├── overflows/<id>_c<i>.jpg     # 各页横向溢出轮播拼接原图（同比例）
├── sitemap-data.json           # 原始采集元数据与正文全部链接
├── scene.json                  # 非线性编辑单一数据源（位置、裁剪、遮罩、标注、连线）
├── scene-data.js               # window.__SCENE__ 镜像，确保 file:// 直接双击打开无 CORS 报错
├── index.html / styles.css / app.js / serve.py
├── render_png.py               # 直接读取 scene.json 用 Pillow 合成静态大图
└── sitemap-figma-board.png     # 最终静态全站拼接大图
```

## 2. `scene.json` 核心字段

- `version`：场景版本号（用于区分本地 `localStorage` 缓存）。
- `brandTitle`：顶部紧凑工具栏显示的画板名称。
- `rootId`：入口首页节点 ID（驱动左侧主干导航树连线）。
- `canvas`：`{ width, height }` 世界坐标画布总尺寸。
- `header`：画布顶部标题条与统计概览，配 `[i]` 说明弹窗。
- `sections`：分区底板数组（`id`、`code`、`title`、`countLabel`、`color`、`bg`、`bgRgb`、`border`、`borderRgb`、`x`、`y`、`width`、`height`、`info`）。
- `pages`：完整纵向页面数组，每项包含：
  - 坐标与尺寸：`x`、`y`、`width`、`displayH`、`imgSrc`。
  - 非破坏性裁剪：`crop: { top, bottom, left, right }`（画板坐标像素，仅裁剪可见窗口与图片偏移，不改动原图）。
  - 四边边缘淡出遮罩：`fade: { top, bottom, left, right }`（前端映射为 CSS `linear-gradient` + `mask-composite: intersect`；Pillow 端映射为逐像素线性 Alpha 渐变通道）。
  - 纸张阴影层级：`elevation`（`flat` / `paper` / `raised` / `floating`）。
  - `overflows`：挂靠在该页右边缘的横向溢出带数组（含相对父页的 `topOffset`、`width`、`height`、`slideCount`、`overflowPx`、`truncated`、独立 `crop` / `fade` 与 `[i]` 标注）。
  - `unlocalized`：该页正文发现但未本地化采集的站内/外链统计与直达链接列表，渲染为页底虚线边界泡泡。
- `pins`：外部生态或用户自定义标注卡片。
- `unlocalizedBubbles`：全局「未本地化站内文章」与「未本地化外部外链」汇总边界泡泡，明确表达画板覆盖范围之外的链接。
- `hubGroups`：每个分区内聚合页到子页的水平母线分组（支持多行自动左翼下穿路由）。
- `crossEdges`：基于正文 DOM 实测提取的跨栏目虚线关联边，节点处挂载紧凑 `[i]` 标记。

## 3. 视觉与交互规范

- 无圆角原则：全站 CSS 统一强制 `border-radius: 0 !important`，所有画框、按钮、标签、弹窗、泡泡均保持锐利直角边缘。
- 纸张与 Figma elevation：通过三层递增弥散阴影（近距接触影 + 中距抬升影 + 远距环境影）区分分区底板、页面主体、向右悬浮的横向溢出带以及顶层 `[i]` 弹窗。
- `[i]` 交互与可访问性：所有 `[i]` 触发器共享单个 `<div id="info-popover" popover="auto" role="tooltip">` 顶层弹窗；鼠标悬停即时打开、移出延迟收起；点击固定展开并允许滚动点击内部外链；按 `Esc` 或点击画布空白处关闭，同时维护 `aria-expanded` 状态。
- 字体符号注意：Pillow 静态合成在 macOS 上默认使用 `PingFang.ttc`，避免使用 `◌` 等系统字体缺失的特殊几何符号（改用 `↗`、`→`、`·` 等稳定字形），防止大图中出现方框豆腐块。

## 4. 静态大图合成与视觉自检

运行 `render_png.py` 会同步完成两件事：

1. 将当前 `scene.json` 写回 `scene-data.js`，保证直接双击 `index.html` 与 HTTP 访问看到完全一致的布局。
2. 用 Pillow 按 `scene.json` 逐层合成点阵底板、标题条、分区底板、全量纵图、悬浮横向溢出带（含右边缘淡出）、未本地化泡泡、外链卡片与 90 度正交关系连线，输出高清 PNG 与可选 QA 局部裁剪图。
