# 采集、深浅色探测与横纵向拼接细节

## 1. 深浅色模式探测原则

- 切勿仅凭当前浏览器的一次截图就断言目标网站是「纯深色」或「纯浅色」。许多现代官网与文档站默认跟随系统 `prefers-color-scheme`。
- 在 `discover_routes.py` 中，脚本会分别在 `set media light` 与 `set media dark` 下检测 `document.body` 背景色与 `<html>` 类名，判定网站是否支持双色主题，并在 `finally` 块中恢复执行前的系统偏好。
- 对外输出对比结论时，如果对比对象包含多个子域名（如主官网、文档站、体验工作台），应对每个子域名分别做浅色与深色双测。

## 2. 消除 15 px 滚动条白缝

在桌面端 Chrome（1440 × 900）下，默认纵向滚动条会占用右侧约 15 px 宽度。直接裁剪 `[0..1440]` 会导致横向轮播拼接处出现周期性 15 px 白条。

采集前向页面注入隐藏滚动条样式，并以 `document.documentElement.clientWidth` 与容器 `getBoundingClientRect().right` 作为真实裁剪右边界：

```css
::-webkit-scrollbar { display: none !important; width: 0 !important; height: 0 !important; }
html, body { scrollbar-width: none !important; }
```

## 3. 懒加载预热与超长页分段竖拼

- 截图前先将全部 `img[loading="lazy"]` 改为 `eager`，并按约 1,600 px 步长平滑向下滚动至页尾（上限约 14 步），触发 IntersectionObserver 图片与动画加载，再回到 `y = 0`。
- 页面高度低于 20,000 px 时，优先使用 `agent-browser screenshot --full` 一次性捕获整页。
- 页面高度超过 20,000 px（常见于包含大量视频或演示卡片的旗舰模型页）时，整页命令容易超时或触发渲染内存上限，自动切入分段竖拼：
  - 按约 880 px 步长滚动视口并读取真实 `window.scrollY` 逐帧拼接。
  - 除首屏（`y = 0`）外，临时将 `position: fixed / sticky` 的顶栏设为 `visibility: hidden`，防止吸顶导航在纵图中反复出现；拼完立即恢复。
  - 当挂载用户真实 Chrome（`--auto-connect`）时，每帧截图前必须校验 `location.href` 仍属于当前目标路径，避免用户顺手切换其他标签页导致无关页面混入纵图。

## 4. 横向滚动与轮播容器展开策略

`capture_site.py` 同时支持两类常见的横向滚动实现：

### 平移式轮播（Embla / Swiper / Slick / 通用轨道）

- 识别 `.embla`（轨道 `.embla__container`）、`.swiper`（轨道 `.swiper-wrapper`）或子元素总右边界超出容器右边界超过 120 px 的横向轨道。
- 读取容器在全页中的真实 `y`、`h`、`left`、`right` 与溢出像素 `overflowR = maxRight - containerRight`。
- 记录轨道初始 `transform` 的 `translateX` 基准值 `baseTx`，关闭过渡动画（`transition: none`），按步长 `usableW = containerRight - containerLeft - 24` 逐步设置 `translate3d(baseTx - deltaX, 0, 0)`，每步仅裁剪容器右端 `[containerRight - take, containerRight]` 的新露出区域并向右拼接。
- 完成后立即恢复轨道原始 `style.transform`。

### 原生水平滚动容器（`overflow-x: auto / scroll`）

- 对非轮播类且 `scrollWidth > clientWidth + 120` 的原生横向滚动元素，按步长递增 `el.scrollLeft`，同样在 `[containerLeft, containerRight]` 范围内裁剪新露出像素并无缝向右拼接，完成后重置 `scrollLeft = 0`。

### 比例对齐与超长截断

- 纵图与横向溢出带必须使用完全一致的缩放系数（默认 `0.5x`，即 1440 px 缩至 720 px），确保在画板中挂载到父页面右边缘时像素高度 1:1 严丝合缝。
- 当单条横向轨道溢出超过 3 屏（默认 `4,320 px`）时，截断至前 3 屏并标记 `truncated: true`，后续在画板与静态大图中自动对右边缘施加透明淡出遮罩，同时保留真实总卡片数与总溢出像素说明。
