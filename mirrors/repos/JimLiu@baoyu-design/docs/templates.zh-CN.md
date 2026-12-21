# 模板：制作、分享与安装

[English](templates.md)

模板是一种可以反复用的做法，专门做某一类作品：按你的风格翻译文章、每周的周报、公司版式的幻灯片、播客导读。它建在
某个内置类型上（docs、slides、design、whiteboard、page、data、sheets、motion、design-system），所以用它做出来的
东西都在那个类型的编辑器里打开，编辑、评论、导出一样不少。模板加上的是“怎么做”：agent 按什么步骤做、保持什么风格、
开始时要你提供什么，有时还有每件新作品的起步内容。

模板不用你手写。用一句话说清楚每件作品是什么，你的 agent 会把整个模板做出来、检查好，再做一个示例。做好以后，可以像
分享 agent skill 一样，把它导出成 `.zip` 文件，或者放进 GitHub 仓库给别人装。

这一页写给人看。agent 按 Open Artifacts skill 里带的[模板制作指南](../skills/open-artifacts/reference/new-template.md)
来做。要做一个有自己页面的类型（有自己的交互或数据，而不是用内置编辑器），看[自己做作品类型](custom-types.zh-CN.md)。

## 用一句话做一个

**在首页上。** 打开**模板库**，在卡片下面点**做一个自己的模板**，写下用它做出来的每件作品是什么。对话框会把这句话
变成一段提示词：点**复制提示词**，粘贴给你的 agent（Claude Code、Codex、Cursor，或者其他装了 Open Artifacts 的应用）。
**设置 → 类型 → 新建类型**的表单最上面也有同样的入口。

**直接跟 agent 说。** 比如：

```text
帮我做一个 Open Artifacts 模板：把播客逐字稿整理成两部分的导读，
先讲要点，再按章节整理原文，语气轻松。
```

也可以输入 `/open-artifacts new-template`，后面跟上你的这句话。两种说法 agent 都会在 skill 里找到制作指南。

agent 会自己做完这些，不用来问你：

1. 定 id（`podcast-digest`）、名字，以及建在哪个内置类型上（文字导读就是 docs）。
2. 定开始时要你提供什么（这里是逐字稿或它的链接），以及一次请求怎么写。
3. 写模板的说明：步骤、风格，素材不合适时怎么办。
4. 每件作品都有相同骨架时（同样的章节、同样的幻灯片版式），加上起步内容。
5. 用 `open-artifacts types check <id> --for-share` 检查，用它做一个示例作品；示例不对，就改模板本身。
6. 告诉你它叫什么、放在哪里、怎么用、怎么分享，并附上示例的链接。

### 这句话怎么写

说清楚每件作品是什么、从什么材料做、哪里体现你的风格。越具体，第一次就越接近你要的。

| 要说的 | 比如 |
| --- | --- |
| 每件作品是什么 | “五页的周报幻灯片”“一页纸的简报”“三张社交卡片” |
| 从什么材料做 | “从我的会议记录”“从一篇文章的链接”“从销售数据的 CSV” |
| 哪里是你的风格 | “用我们的品牌色”“短句，不用行话”“最后总是写下一步” |

几个好用的例子：

- “把英文文章翻译成中文，用我的风格：术语进词汇表，文化背景用简短注释解释，保留原文的小标题。”
- “用我的笔记做每周进展幻灯片：标题、三个进展、三个风险、下周计划，用我们的深色主题。”
- “从一个需求做给工程师看的一页产品简报：问题、用户、范围、待定问题。”
- “从任意一篇文章做一个测验页面：十道单选题，最后给分数，并解释答案。”

手头有满意的参考（文件、链接、作品），连同这句话一起交给 agent。

## 从已有的东西开始

- **一件满意的作品。** 在首页这件作品卡片的「更多操作」菜单里选**存成模板…**：它的内容成为模板的起步内容。然后让
  agent 收尾（“把我的模板 weekly-deck 做完：示例文字换成占位内容，写好它的说明”）。
- **一个 agent skill。** 让 agent 把它变成模板（“把 ~/.claude/skills/translate 这个 skill 做成 Open Artifacts 模板”）。
  它的说明和参考文件会带过来；脚本不会，agent 会把调用脚本的步骤改写成自己来做。
- **用表单。** 在“做一个模板”对话框里点**自己填写 id 和内置类型**，就是原来的表单：id、名字、内置类型、放在哪里。
  它建好文件夹，再给你一段提示词，交给 agent 填完。

## 使用

- 用你自己的话跟任何 agent 说：模板里写着它适合什么时候用，agent 会选上它。
- 输入 `/open-artifacts <id> <要做什么>`。
- 在首页，点**新建**里或**模板库**（“这台电脑”下）它的卡片。开始表单会问它需要什么；点**开始**就建好作品，你填的内容
  成为交给 agent 的第一条请求（见[从模板开始](library.zh-CN.md#从模板开始)）。

用模板做出来的作品就是那个内置类型的作品：在任何电脑上都一样打开、导出，哪怕那台电脑没装这个模板。之后你改了模板，
已经做好的作品保持原样，只有新作品从新版本开始。

## 分享

### 导出成 `.zip` 文件

在**设置 → 类型**里这个模板旁边，或者**模板库**里它的详情中，点**导出**。下载文件夹里会出现 `<id>-<version>.zip`，
像普通文件一样发给别人。命令行里用 `open-artifacts types pack <id>`，得到的是同一个文件。

导出前会先检查。还不能分享时（文件夹里有脚本、缺字段、起步内容打不开），它会告诉你还差什么，并给你一段提示词让
agent 修好；修好再导出一次。

### 放进 GitHub 仓库

把模板的文件夹放进一个 GitHub 仓库：文件放在仓库最上层，或者仓库里的某个文件夹。别人用地址就能装：

```bash
open-artifacts types install jim/podcast-digest                      # 文件在仓库最上层
open-artifacts types install jim/templates/podcast-digest           # 仓库里的一个文件夹
open-artifacts types install jim/templates/podcast-digest#v1.2      # 指定分支或标签
open-artifacts types install https://github.com/jim/templates/tree/main/podcast-digest
```

也可以把地址粘贴到**安装类型**里。安装读的是最新一次提交；`open-artifacts types update <id>` 会再读一次。仓库要是
公开的；私有仓库请分享 `.zip`。

### 放进市场

市场是一个列出多个模板的仓库。别人添加一次，就能在首页的**模板库**里安装其中的模板。见
[做一个市场](custom-types.zh-CN.md#做一个市场)。

### 放到你的网站

如果你有自己的 Open Artifacts 网站，可以把模板发布上去：见[发布到网站](custom-types.zh-CN.md#发布到网站)。

## 安装

在首页的**设置 → 类型**里点**安装类型**，或者在**模板库**卡片下面点**从文件或 GitHub 安装…**。选 `.zip` 文件，或者
填地址：`https://` 地址、GitHub 仓库（`owner/repo`）、仓库里的文件夹（`owner/repo/path`），或者文件夹的
`github.com` 地址。命令行里：

```bash
open-artifacts types install ./podcast-digest-1.0.0.zip
open-artifacts types install ./podcast-digest                         # 一个文件夹
open-artifacts types install jim/templates/podcast-digest             # 从 GitHub
open-artifacts types install ./podcast-digest-1.0.0.zip --as digest   # 换一个 id
```

安装之前会先给你看它是什么：名字、版本、来源、能用什么，以及它的完整说明（agent 会读到的内容）。0.34 以前的
`.oatype` 文件照样能装。你在访达或资源管理器里自己压缩的 zip 也行：文件可以直接在压缩包最上层，`__MACOSX/` 和
`.DS_Store` 会被略过。如果那个仓库是一个市场，会提示你把它当市场添加。

别人做的模板能做的事比你自己的少：见[安装别人的类型](custom-types.zh-CN.md#安装别人的类型)。

## 模板里有什么

```text
podcast-digest/
  artifact-type.json   名字、建在哪个内置类型上、开始时要什么、开始提示词、卡片上的文字
  SKILL.md             agent 遵循的步骤、风格和取舍
  starter/             可选：每件新作品的起步内容
  reference/           可选：SKILL.md 提到的更长的指南（词汇表、风格指南）
  icon.svg、preview/   可选：卡片上的图标和图片
```

建在哪个内置类型上，看每件作品是什么：

| 每件作品是 | 内置类型 |
| --- | --- |
| 文字：文章、译文、报告、笔记 | docs |
| 一套幻灯片 | slides |
| 版式精确的视觉稿：社交卡片、海报、App 界面 | design |
| 图示、流程、头脑风暴 | whiteboard |
| 可以交互的页面：小工具、测验、小游戏 | page |
| 从数据做的看板 | data |
| 带公式的表格 | sheets |
| 动画视频 | motion |
| 品牌手册 | design-system |

字段、每种内置类型的起步内容和检查规则，见[自己做作品类型](custom-types.zh-CN.md#模板)里的“模板”一节。

## 要广泛分享之前

告诉 agent 这个模板是给别人用的，它会补上这些：

- 能通过 `open-artifacts types check <id> --for-share`，用它做的示例看起来没问题。
- 名字清楚，一句话的描述，开始时问的问题少。
- 许可证和作者，有主页的话也写上。
- 一个图标，以及一到六张用它做的真实作品的截图。
- 卡片文字翻译成你的用户读的其他语言。
- 示例内容是你自己的、公有领域的，或者是编的并且标明了。
- 每个版本的 `uid` 都不变，每次分享改动时调高 `version`。
