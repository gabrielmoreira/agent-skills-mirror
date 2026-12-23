---
name: site-to-figma-canvas
description: >-
  将任意目标网站（顶栏、子栏目与页脚页面）逆向采集并重建为类似 Figma 的无限画板网页与全站拼接大图。
  支持深浅色模式探测、单页完整纵向拼接、横向滚动轮播向右无缝溢出展开、无圆角纸张阴影（elevation）、
  低噪 [i] 悬停/点击标注弹窗、未本地化外链与内部文章边界泡泡，以及基于 scene.json 的非线性拖拽定位、
  四边裁剪、边缘淡出遮罩与 Pillow 无损大图重渲染。
  适用于用户要求分析竞品或参考网站全站结构、采集多栏目页面、生成类 Figma 网站地图或搭建非线性网页拆解画板时。
license: Apache-2.0
author: github/cafe3310
depends_on_skill:
  - agent-browser
depends_on_binary:
  - python3
---

# 网站逆向无限画板与全站地图

把任意目标网站的顶栏、子栏目与页脚页面逆向拆解为数据驱动的无限画板网页项目，同时支持离线合成一张高分辨率全站拼接大图。

## 适用边界

- 适用于需要系统盘点竞品、标杆官网或产品站群信息架构、页面体量、横向交互与跨页跳转关系的场景。
- 仅查看单页文字、做普通单张截图或接口排查时，不需要启动本流程。

## 依赖检查

开始前确认本地环境满足三项依赖：

- `agent-browser` 可用（需要登录态或内网访问时优先 `--auto-connect` 挂载用户真实浏览器）。
- `python3` 与 `Pillow`（`python3 -c "import PIL"`）可用。

## 按需查阅的参考文档

- 路由发现、深浅色探测、超长页分段竖拼、Embla/Swiper/原生 `overflow-x` 横向溢出展开细节：[references/capture-and-carousels.md](./references/capture-and-carousels.md)
- `scene.json` 场景结构、无圆角纸张 elevation 规范、非破坏性裁剪与边缘淡出遮罩算法、未本地化泡泡与 Pillow 渲染说明：[references/canvas-and-schema.md](./references/canvas-and-schema.md)

## 标准工作流

### 1. 探测路由与深浅色主题

运行 [scripts/discover_routes.py](./scripts/discover_routes.py) 扫描目标站点顶栏与页脚链接，并同时测试浅色与深色系统偏好（`prefers-color-scheme: light` 与 `dark`）：

```bash
python3 scripts/discover_routes.py \
  --url "https://example.com/" \
  --out "./output/routes.json" \
  --session "site-map"
```

根据生成的 `routes.json` 审阅并按需增删需要本地化采集的页面与分区；确认采用浅色还是深色模式采集（通常浅色模式在画板上辨识度更高，且需在说明中记录该站是否支持双色跟随系统）。

### 2. 全量采集完整纵图与横向溢出带

运行 [scripts/capture_site.py](./scripts/capture_site.py) 批量采集 `routes.json` 中的全部页面：

```bash
python3 scripts/capture_site.py \
  --routes "./output/routes.json" \
  --out-dir "./output" \
  --media light \
  --session "site-map"
```

脚本会自动产出 `full/*.jpg`（完整纵向全图）、`overflows/*_c*.jpg`（按与纵图同比例无缝拼接的横向轮播溢出带）与 `sitemap-data.json`（含页面高度、主题属性、轮播坐标与正文全部链接）。

### 3. 编译场景图并生成无限画板小项目

运行 [scripts/compile_scene.py](./scripts/compile_scene.py) 生成无碰撞多行布局的 `scene.json` 与 `scene-data.js`，并将 [templates/canvas/](./templates/canvas/) 复制到产出目录：

```bash
python3 scripts/compile_scene.py \
  --data "./output/sitemap-data.json" \
  --out-dir "./output" \
  --copy-template
```

编译阶段会自动完成三件事：

- 按每页最大横向溢出宽度动态计算列间距，避免溢出轮播撞到右侧页面。
- 基于正文 `bodyLinks` 提取已采集页面之间的实测跨栏目跳转关系。
- 统计所有未纳入本地化采集的站内延伸文章/子页与外部域名链接，生成逐页底部的「未本地化泡泡」与全局「未本地化边界总览泡泡」。

### 4. 无损合成全站拼接大图

运行产出目录或本技能的 [scripts/render_png.py](./scripts/render_png.py)，直接读取 `scene.json` 用 Pillow 合成静态大图与 QA 裁剪图：

```bash
python3 scripts/render_png.py "./output/scene.json" --qa-dir "/tmp/site_map_qa"
```

不要依赖无头 Chrome 对超过 10,000 px 的 CSS 缩放画布整页截屏（容易触发软件光栅化离屏瓦片丢图）；统一由 Pillow 读取 `scene.json` 渲染，保证全量纵图、横向溢出带与边缘淡出遮罩 100% 落盘。

### 5. 视觉自检（交付前必须执行）

用图像查看工具检查两类证据后再交付：

- 检查 `/tmp/site_map_qa/` 中的全景图与分区局部放大图，排查串页截图（用户切标签页导致）、文字溢出边框、字体缺字方块（如部分特殊 Unicode 符号在 PingFang 下缺失）或连线遮挡标题。
- 启动本地服务（`python3 serve.py` 或 `python3 -m http.server`）在浏览器打开 `index.html`，实测验证 `[i]` 悬停/点击弹窗（含未本地化链接直达列表）与「编辑画板」中的拖拽、裁剪、淡出遮罩是否正常。

### 6. 交付与二次非线性编辑

- 向用户提供交互式无限画板入口（本地 HTTP 地址与可直接双击的 `index.html`）、静态全站大图 PNG，以及文字版结构调研索引。
- 若用户在画板「编辑画板」中调整了坐标、四边裁剪、边缘淡出或 `[i]` 标注并导出新 `scene.json`，将其覆盖到产出目录后重新执行 `python3 render_png.py` 即可同步更新静态大图与 `scene-data.js`。

## 硬性视觉与工程约束

- 禁止圆角边框。所有分区底板、页面画框、按钮、`[i]` 触发器、气泡与弹窗均保持 `border-radius: 0`，通过类似纸张和 Figma 的多层阴影（elevation）与细线边界表达层次。
- 纵向不强行裁切。单页默认按真实纵向滚动长度完整展开，直观暴露不同页面的体量差异；裁剪只作为画板内的非破坏性可逆参数存在。
- 横向滚动向右溢出。横向轮播与横向滚动区必须对齐父页面真实纵向 Y 坐标向右溢出拼接；超过 3 屏的超长轨道做右边缘透明淡出遮罩，并在标签标明总卡片数与溢出像素。
- 标注统一收拢至 `[i]`。画布上不堆砌大段说明文字，页面说明、轮播统计、跨栏连线理由与未本地化链接清单全部放入 `[i]` 悬停/点击原生 Popover 中展示。
- 明确标注未本地化边界。凡正文中存在但未截图本地化的站内文章与外部链接，必须通过虚线边界泡泡明确告知「并未本地化这些链接」并提供直达原链。
- 主题状态必须还原。凡在脚本中调用 `agent-browser set media light/dark`，必须在 `try ... finally` 中恢复用户原始主题偏好。
