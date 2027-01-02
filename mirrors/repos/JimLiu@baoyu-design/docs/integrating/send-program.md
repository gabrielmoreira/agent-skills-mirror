# Writing a program to send docs with

[中文](send-program.zh-CN.md)

A doc can go from its page to WeChat, Feishu, Google Docs or a blog ([Sending a doc](../send.md)). A program of your own can
be such a **send target** too: your company's wiki, a mailing service, a folder of posts. The daemon turns the doc into a
file and starts your program with it. The program reads one request on standard input, answers lines of JSON on standard
output, and exits. Any language will do.

A site with a server of its own needs no program: [an endpoint on the site](blog-endpoint.md) takes docs from any computer.

The person sets it up, never the agent: a target runs a program with a key.

## An example

This one puts a doc into a blog's folder of posts, as Markdown with a title on top. Save it as `~/bin/to-blog.mjs`:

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

Add it in **Settings → Send targets → Add a target**, or in a terminal, then send:

```bash
open-artifacts send targets add blog --label "My blog" --set folder=/Users/me/blog/posts -- node ~/bin/to-blog.mjs
open-artifacts send targets test blog
open-artifacts send <artifact> --to blog --field slug=hello
```

Add `--agent-may-send on` to let agents send to it too when you ask them ([Ask your agent to send
it](../send.md#ask-your-agent-to-send-it)).

## The two commands

```text
<program> [args] describe   standard input: {"v": 1, "config": {...}}   → standard output: one description
<program> [args] run        standard input: one request                 → standard output: JSON lines
```

The daemon runs the target's `command` (a list: the program and its arguments) with the word `describe` or `run` added at
the end. `config` is the target's settings (`--set name=value`), all of them text.

### `describe`

Answer one JSON object. Every field is optional, so `{}` is a description too.

| Field | Means |
| --- | --- |
| `label` | what lists show, up to 80 characters; the person's own label wins |
| `format` | the file you want: `markdown` (when left out), `docx`, `pdf`, `html`, `text` or `article` ([below](#pictures-article)). The person can set another for the target. A doc can only go to a target whose format its type writes |
| `fields` | what the send form asks each time, up to 40: `[{name, label, type, format?, required?, maxLength?, help?, choices?, newOnly?}]`. `type` is `text`, `textarea`, `picture`, `switch` or `choice` (with `choices: [{id, label}]`). `format: "url"` marks a `text` that has to be a web address: anything else is refused before your program runs. A field with the name of one of the doc's properties is [filled in from it](../send.md#what-is-filled-in-for-you). `newOnly: true` marks a field that counts only for something new: a send that updates neither shows nor passes it. The title is always asked, so it is not one of them |
| `titleMax` | the longest title, in characters |
| `update` | `replace` when you can replace what an earlier send made, `none` (when left out) when every send makes a new one |
| `leaves` | `document` (when left out) or `draft`: what a send leaves there |
| `article` | with `format: "article"`: `{pictures: {types, maxBytes?, maxWidth?}, links?, look?, markdown?, videos?}` |

Reading a local doc can list your program in `send_targets` without running it. To get the current fields, an agent
uses `Artifact {action: "call", url, name: "send", args: {}}`. This can request a description, as can Settings, a test
and a send. Answer within 15 seconds without sending anything. Settings reports any errors in the description.

### `run`

Standard input is one request:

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

| Field | Means |
| --- | --- |
| `doc` | `title` as the person left it, not over `titleMax`; `language` (`en`, `zh-CN`, …); `artifact`, its id here; `tab`, when one part of the doc is sent |
| `file` | the doc, as an absolute path to read |
| `fields` | what was filled in: text, `true` or `false` for a switch, a choice's `id`, the absolute path of a file for a picture. A field nobody filled in is left out. The daemon has checked what is required and how long it is |
| `previous` | `{id, url?}`, what you answered last time, when this send is to replace it; else `null` |
| `pictures` | with `article` only |

Answer with JSON lines on standard output:

```text
{"progress": {"step": "Uploading pictures", "done": 1, "total": 5}}
{"result": {"id": "hello.md", "url": "https://blog.example/hello", "state": "created"}}
```

or `{"error": {"code": "bad_credentials", "message": "…", "fix": "…"}}`. Progress is optional; its `step` is shown to the
person as you write it. Lines that are not JSON are skipped, and the first `result` or `error` is the answer.

The result:

| Field | Means |
| --- | --- |
| `id` | what you need to find it again, up to 2,000 characters. It comes back as `previous.id`. Without one the next send makes a new one |
| `url` | where the person opens it. Only an `http` or `https` address becomes a link |
| `state` | `created`, `updated` or `draft` |
| `notes` | what did not come along: `[{code, what, count}]`. `code` is `dropped` (`what`: `image`, `video`, `chart`, …), `kept_as_text`, or `warning` (`what`: a sentence) |

An error's `code` can be `invalid_request`, `not_found`, `needs_sign_in`, `bad_credentials`, `too_large`,
`previous_gone`, `remote_changed`, `rate_limited`, `timeout`, `uncertain` or `upstream_error`; any other becomes
`upstream_error`. `message` and `fix` are shown to the person. Three of them do more:

- `previous_gone`: what you were to replace is not there any more. The person is offered to send a new one.
- `remote_changed`: someone changed it there since. The person is asked before it is replaced.
- `uncertain`: the connection broke after you asked the service to make it, so it may be there twice if it is sent again.

The daemon never sends again by itself.

## Pictures: `article`

A `markdown` or `text` file holds the words without the picture files. `docx`, `pdf` and `html` (a whole page) hold the
pictures inside the file. When your service wants plain HTML and each picture uploaded on its own, ask for `article`.
`file.path` is then a JSON file:

| Field | Means |
| --- | --- |
| `title`, `digest`, `language` | the doc's title, its first words (up to 120 characters), its language |
| `html` | the body, with inline styles only: no `<style>`, `class`, `id` or script (a page's keeps an `id` that its SVG refers to) |
| `markdown` | with `article.markdown`: the same text as Markdown |
| `videos` | with `article.videos`: the videos that go along |
| `characters` | how many characters a reader sees |

and the request has `pictures: [{name, key, path, mime, bytes, alt, w, h}]`. The HTML names a picture
`<img src="oa-picture:p1">`: upload the file at `path`, then put its address there. In the article of a page, a picture can also be
`<image href="oa-picture:p2">` in an inline SVG or `url(oa-picture:p3)` in a `style`, so replace every `oa-picture:` name. The same picture has the same `key` on
every send, so a program that remembers addresses by it uploads nothing twice.

`article.pictures.types` in your description says which types you take, of `image/png`, `image/jpeg`, `image/gif` and
`image/webp`; `maxBytes` and `maxWidth` say how large. The doc's pictures are converted to fit; a page with one that does not fit is not sent. `article.links` is `keep`,
or `notes` for a service that takes links out: they become a numbered list at the end.

Three more parts of `article` are for a place that has a style sheet of its own, such as a blog. They are for docs: a page
keeps its styles and has no Markdown or videos.

- **`look: "plain"`** gives the tags alone, without any `style`. The only classes and ids are a code block's
  `class="language-…"` and those of footnotes. `styled` is what you get when it is left out.
- **`markdown: true`** adds the same text as Markdown under `markdown`: CommonMark with the tables, task lists and
  strikethrough of GitHub and `[^1]` footnotes, without any HTML. Its pictures are `![alt](oa-picture:p1)`.
- **`videos: {types, maxBytes?}`** lets uploaded videos go along, of the types `video/mp4` and `video/webm`. They are never
  converted: one that does not fit, like every video without this, is a line with its name.

The request does not list the videos. They are in the JSON file, as `videos: [{name, key, file, mime, bytes, title}]`, where
`file` is relative to the JSON file's folder. In the text a video is always exactly

```html
<video src="oa-video:v1" controls preload="metadata"><a href="oa-video:v1">▶ its name</a></video>
```

in HTML and `[▶ its name](oa-video:v1)` in Markdown. Put the uploaded address in place of `oa-video:v1`, or the name in place
of all of it when your service does not take the file.

## Where it runs

It runs the way a [media command source](media.md#where-it-runs) does:

- **No shell.** A command whose first word is `node` runs with the Node.js that runs Open Artifacts. `~`, or a word that
  starts with `~/`, is your home folder; nothing else is expanded.
- **An empty folder** of its own is its working folder, removed when it ends. So is the doc's file: copy what you keep.
- **A short environment**: the home, the user, `PATH`, the locale, the temporary and `XDG_*` folders, Windows' system
  variables, proxies and certificates. Anything else your program needs goes in the target's settings.
- **The key** is in `OPEN_ARTIFACTS_SEND_KEY` when the target has one, never in the arguments or on standard input. Give it
  in Settings, with `--secret-stdin`, or with `--secret-env NAME` to have it read from that variable of the daemon's
  environment when the program runs. Never print it; the daemon takes it out of what your program says anyway.
- **A send has 10 minutes** in all, the doc's conversion included. The time limit and **Cancel** end the program and all it
  started: `SIGTERM`, then `SIGKILL` 2 seconds later.
- **Standard error** goes to the daemon's log (`logs/daemon.log` in the Open Artifacts home folder), with the key taken out.

The working program the tests use is
[`packages/daemon/test/fixtures/send-program.mjs`](../../packages/daemon/test/fixtures/send-program.mjs).
