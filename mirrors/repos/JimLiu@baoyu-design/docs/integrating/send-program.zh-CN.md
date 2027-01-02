# 编写发送文档的程序

[English](send-program.md)

文档可以从页面直接发到公众号、飞书、Google Docs 或博客（见[发送文档](../send.zh-CN.md)）。你自己写的程序也能当**发送目标**：发到
公司的 wiki、邮件服务，或者存进放文章的文件夹。daemon 把文档转成文件，启动你的程序；程序从标准输入读一个请求，在标准输出上一行一个 JSON
作答，然后退出。用什么语言写都行。

目标由用户来设置，agent 不能：它会带着密钥运行一个程序。

网站自己有服务端的话，不用写程序：[在网站上加一个接口](blog-endpoint.zh-CN.md)，哪台电脑都能往那里发。

## 例子

这个程序把文档存成 Markdown，在开头写上标题，放进博客的文章文件夹。保存为 `~/bin/to-blog.mjs`：

```js
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

const answer = (value) => console.log(JSON.stringify(value));
const { config, doc, file, fields, previous } = JSON.parse(readFileSync(0, 'utf8'));

if (process.argv.at(-1) === 'describe') {
  answer({
    format: 'markdown',
    update: 'replace',
    fields: [{ name: 'slug', label: 'Address', type: 'text', required: true, maxLength: 60 }],
  });
} else if (!config.folder) {
  answer({ error: { code: 'invalid_request', message: 'No folder is set.', fix: 'Add the setting "folder".' } });
} else {
  const id = previous?.id ?? basename(`${fields.slug}.md`);
  writeFileSync(join(config.folder, id), `---\ntitle: ${JSON.stringify(doc.title)}\n---\n\n${readFileSync(file.path, 'utf8')}`);
  answer({ result: { id, url: `https://blog.example/${basename(id, '.md')}`, state: previous ? 'updated' : 'created' } });
}
```

在**设置 → 发送目标 → 添加目标**里添加它，或者在终端里添加，然后发送：

```bash
open-artifacts send targets add blog --label "我的博客" --set folder=/Users/me/blog/posts -- node ~/bin/to-blog.mjs
open-artifacts send targets test blog
open-artifacts send <作品> --to blog --field slug=hello
```

加上 `--agent-may-send on`，你让 Agent 发时，它也能发到这里（见[让 Agent 替你发](../send.zh-CN.md#让-agent-替你发)）。

## 两个命令

```text
<程序> [参数] describe   标准输入：{"v": 1, "config": {...}}   → 标准输出：一份说明
<程序> [参数] run        标准输入：一个请求                     → 标准输出：一行一个 JSON
```

daemon 运行目标的 `command`（一个列表：程序和它的参数），在最后加上 `describe` 或 `run`。`config` 是目标的设置项
（`--set 名字=值`），值都是文字。

### `describe`

回答一个 JSON 对象。每个字段都可以不写，只回答 `{}` 也行。

| 字段 | 含义 |
| --- | --- |
| `label` | 列表里显示的名字，最多 80 个字符；用户自己起的名字优先 |
| `format` | 你要的文件：`markdown`（不写就是它）、`docx`、`pdf`、`html`、`text` 或 `article`（[见下文](#图片article)）。用户可以给目标另选一种。文档的类型能导出这种格式，才能发到这个目标 |
| `fields` | 每次发送时表单要问的内容，最多 40 项：`[{name, label, type, format?, required?, maxLength?, help?, choices?, newOnly?}]`。`type` 是 `text`、`textarea`、`picture`、`switch` 或 `choice`（带 `choices: [{id, label}]`）。`format: "url"` 表示这个 `text` 必须是网址，填了别的，不会运行你的程序。字段和文档的某个属性同名时，会[自动填好](../send.zh-CN.md#自动填好的内容)。`newOnly: true` 表示只在新建时有用：更新时不显示，也不传。标题总会问，不用写在这里 |
| `titleMax` | 标题最多几个字符 |
| `update` | 能替换上次发送的那篇就写 `replace`；`none`（不写就是它）表示每次都新建 |
| `leaves` | 发送后在那边留下什么：`document`（不写就是它）或 `draft`（草稿） |
| `article` | `format` 为 `"article"` 时用：`{pictures: {types, maxBytes?, maxWidth?}, links?, look?, markdown?, videos?}` |

Agent 读取本地文档时，`send_targets` 可以列出你的程序，但不会运行它。Agent 用 `Artifact {action: "call", url, name: "send", args: {}}`
查最新字段时，和设置页、测试、发送一样，都可能向程序询问说明。请在 15 秒内回答，别真的发送。说明有误时，设置页会写明哪里不对。

### `run`

标准输入是一个请求：

```json
{
  "v": 1,
  "config": {"folder": "/Users/me/blog/posts"},
  "doc": {"title": "Hello", "language": "en", "artifact": "art_…", "tab": "t1"},
  "file": {"path": "/tmp/open-artifacts-send-Ab12/doc.md", "mime": "text/markdown", "format": "markdown"},
  "fields": {"slug": "hello"},
  "previous": null
}
```

| 字段 | 含义 |
| --- | --- |
| `doc` | `title` 是用户最后填的标题，不超过 `titleMax`；`language`（`en`、`zh-CN` 等）；`artifact` 是它在这里的 id；只发文档的一部分时有 `tab` |
| `file` | 文档的文件，绝对路径，供你读取 |
| `fields` | 填了的内容：文字，开关是 `true` 或 `false`，选项是它的 `id`，图片是文件的绝对路径。没填的不出现。必填和长度 daemon 已经检查过 |
| `previous` | 这次要替换上次那篇时，是你上次回答的 `{id, url?}`；否则是 `null` |
| `pictures` | 只有 `article` 才有 |

在标准输出上一行一个 JSON 作答：

```text
{"progress": {"step": "Uploading pictures", "done": 1, "total": 5}}
{"result": {"id": "hello.md", "url": "https://blog.example/hello", "state": "created"}}
```

或者 `{"error": {"code": "bad_credentials", "message": "…", "fix": "…"}}`。进度可以不报；`step` 会原样显示给用户。不是 JSON
的行会跳过，第一个 `result` 或 `error` 就是答案。

结果：

| 字段 | 含义 |
| --- | --- |
| `id` | 你靠它再找到这篇，最多 2,000 个字符。下次作为 `previous.id` 还给你。不给的话，下次发送会新建一篇 |
| `url` | 用户打开它的地址。只有 `http` 或 `https` 地址会变成链接 |
| `state` | `created`（新建）、`updated`（更新）或 `draft`（草稿） |
| `notes` | 没带过去的内容：`[{code, what, count}]`。`code` 是 `dropped`（`what` 写 `image`、`video`、`chart` 等）、`kept_as_text`（变成了文字），或 `warning`（`what` 写一句话） |

错误的 `code` 可以是 `invalid_request`、`not_found`、`needs_sign_in`、`bad_credentials`、`too_large`、`previous_gone`、
`remote_changed`、`rate_limited`、`timeout`、`uncertain` 或 `upstream_error`，其他的一律当作 `upstream_error`。`message` 和 `fix`
会显示给用户。其中三个有特别的作用：

- `previous_gone`：要替换的那篇已经不在了。会问用户要不要新建一篇。
- `remote_changed`：上次发送以后有人在那边改过。替换之前会先问用户。
- `uncertain`：你让对方新建之后连接断了，再发一次可能会有两篇。

daemon 从不自己重发。

## 图片：`article`

`markdown` 和 `text` 文件里只有文字，不带图片文件；`docx`、`pdf` 和 `html`（一整个网页）的图片在文件里面。如果对方要的是简单的 HTML，图片要逐张上传，就用
`article`。这时 `file.path` 是一个 JSON 文件：

| 字段 | 含义 |
| --- | --- |
| `title`、`digest`、`language` | 文档的标题、开头的文字（最多 120 个字符）、语言 |
| `html` | 正文，只用行内样式：没有 `<style>`、`class`、`id` 和脚本 |
| `markdown` | 说明里写了 `article.markdown` 才有：同一份正文的 Markdown |
| `videos` | 说明里写了 `article.videos` 才有：一起带来的视频 |
| `characters` | 读者看到多少个字符 |

请求里还有 `pictures: [{name, key, path, mime, bytes, alt, w, h}]`。HTML 里的图片写作 `<img src="oa-picture:p1">`：上传 `path`
指的文件，再把得到的地址填进去。页面的文章里，图片还可能是行内 SVG 的 `<image href="oa-picture:p2">`，或 `style` 里的 `url(oa-picture:p3)`，
所以要替换每一个 `oa-picture:` 名字。同一张图每次发送的 `key` 都一样，程序按它记住地址，就不用重复上传。

说明里的 `article.pictures.types` 写你收哪些类型：`image/png`、`image/jpeg`、`image/gif`、`image/webp`；`maxBytes` 和 `maxWidth`
写最大多少。文档的图片会转换到符合要求；页面里有不符合的图片就不会发送。`article.links` 写 `keep` 保留链接；对方不收链接时写 `notes`，链接会变成文末的编号列表。

博客这类有自己样式表的地方，还可以在 `article` 里写下面三项。它们只对文档有用：页面保留自己的样式，没有 Markdown 和视频。

- **`look: "plain"`**：只有标签，没有任何 `style`。`class` 和 `id` 只用在代码块的 `class="language-…"` 和脚注上。不写就是 `styled`。
- **`markdown: true`**：在 `markdown` 里再给一份同样内容的 Markdown。它是 CommonMark，加上 GitHub 的表格、任务列表和删除线，脚注写作 `[^1]`，
  里面没有 HTML。图片写作 `![alt](oa-picture:p1)`。
- **`videos: {types, maxBytes?}`**：上传的视频也一起带来，类型是 `video/mp4` 和 `video/webm`。视频不会转换。不符合要求的只留一行名字，没写这一项时，
  所有视频都是这样。

请求里不列出视频，它们在那个 JSON 文件里：`videos: [{name, key, file, mime, bytes, title}]`，`file` 是相对于 JSON 文件所在文件夹的路径。视频在 HTML
里固定写成

```html
<video src="oa-video:v1" controls preload="metadata"><a href="oa-video:v1">▶ its name</a></video>
```

在 Markdown 里写成 `[▶ its name](oa-video:v1)`。上传之后，用得到的地址替换 `oa-video:v1`。对方不收这个文件时，把整段换成它的名字。

## 在哪里运行

和[媒体来源程序](media.zh-CN.md#它在什么环境里运行)一样：

- **不经过 shell。**第一个词是 `node` 的命令，用运行 Open Artifacts 的那个 Node.js 来跑。`~` 或以 `~/` 开头的词是你的主目录，别的都不展开。
- **工作目录是一个新的空文件夹**，程序结束后删除。文档的文件也一样：要留的自己复制一份。
- **环境变量很少**：主目录、用户、`PATH`、语言、临时目录和 `XDG_*`、Windows 的系统变量、代理和证书。程序还需要别的，写进目标的设置项。
- **密钥**在 `OPEN_ARTIFACTS_SEND_KEY` 里（目标有密钥时），从不放进参数或标准输入。在设置页里填，或者用 `--secret-stdin`；也可以用
  `--secret-env 名字`，运行时再从 daemon 的那个环境变量里读。不要把它打印出来；就算打印了，daemon 也会从程序的输出里去掉。
- **一次发送最多 10 分钟**，转换文档的时间也算在内。到时间或者用户点**取消**，程序和它启动的一切都会结束：先 `SIGTERM`，2 秒后 `SIGKILL`。
- **标准错误**写进 daemon 的日志（Open Artifacts 主目录里的 `logs/daemon.log`），密钥会去掉。

测试用的完整程序在
[`packages/daemon/test/fixtures/send-program.mjs`](../../packages/daemon/test/fixtures/send-program.mjs)。
