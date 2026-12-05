# 版式原型与信息密度规则

对应 `scripts/build-deck-stdlib.py` v3.5.1 支持的全部版式。版式从「这一页要说服听众什么」推导，不从模板旧内容页推导。

## 画布

- 16:9，13.333 × 7.5 英寸；左右边距 0.72 英寸，页脚 6.98 英寸起。
- 标题区 0.36–1.68 英寸；正文区 2.1–6.7 英寸。
- 顶部强调短线 + 左侧主色竖条构成统一视觉骨架；每页右下角页码，学术页页脚写来源。

## 一页一结论

- 标题写结论，不写「背景」「方法」这类标签；标签放 `kicker`。
- 要点 ≤6 条、单条 ≤40 字；超了拆页，不缩字号硬塞。
- 正文字号从层级和渲染可读性决定，中文 Microsoft YaHei；生成器只在确实放不下时按 1pt 递减，最低 12pt。

## 版式原型

| 版式 | 何时用 | 关键字段 |
| --- | --- | --- |
| `cover` | 开场 | title / subtitle / author / institution / date |
| `section` | 章节过渡 | kicker（大号序号）/ title / subtitle |
| `statement` | 一个必须被记住的判断 | statement / detail / source |
| `bullets` | 并列的少量论点 | bullets[] / source |
| `two-col` | 两组对照或两条路径 | left / right（heading + body）/ source |
| `cards` | 3–4 个同层级维度 | items[]（heading + body）/ columns |
| `kpi` | 关键数字概览 | items[]（value / label / note）/ takeaway |
| `timeline` | 演进、里程碑 | items[]（date / label / detail） |
| `process` | 方法或流程 | items[]（label / detail）/ takeaway |
| `comparison` | 明确取舍、优劣势 | left / right / takeaway |
| `evidence` | 2×2 独立证据链 | items[]（label / text / source） |
| `figure` | 单张科研图 + 解读 | image / imageSide / bullets / caption |
| `data` | 定量结果 | chart.categories / chart.values / takeaway / source |
| `quote` | 一句立场或引文 | quote / attribution |
| `summary` | 收束，三条以内 | points[] |
| `end` | 结束 | title / subtitle |

## 节奏约束

- 连续两页以上不要使用同一可见骨架；允许左图右文，但不要在整稿里反复偷懒使用。
- 证据密度高的页面优先 `evidence` / `figure` / `data`；结论页优先 `statement` / `summary`。
- 有模板时，Template DNA 决定配色、字体、标题处理、页脚与装饰母题；本表只决定正文版式。

## 字体与配色

- 中文用 Microsoft YaHei；用户或模板指定时从其规定。字体缺失时 `check-fonts.mjs` 报出来，换字体重生成，不靠缩字号掩盖。
- 主色深蓝 `#1F3A5F` 用于标题与深色页；强调色砖红 `#C8553D` 只用于序号、竖条、结论标签。
- 纸色 `#F7F4EE` 做背景，卡片纯白，分隔线 `#D9D4C9`。一页最多三种颜色（不含黑白灰）。

## 证据与出处

- 每个内容页底部写 `source`：数据来源、样本量、是否预实验。
- 演示数据必须写「演示用」，不能让人误以为是最终结果。
- 没有出处的结论写进 `openQuestions`，不要上页面。
