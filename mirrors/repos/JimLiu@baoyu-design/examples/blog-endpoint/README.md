# A blog that docs can be sent to

A small blog with a [Micropub](https://www.w3.org/TR/micropub/) endpoint, in one Node file without dependencies. It does
everything [Adding an endpoint to your site](../../docs/integrating/blog-endpoint.md) describes, so it is both an example to
copy from and a place to try sending to.

```bash
export BLOG_TOKEN=$(openssl rand -hex 32)
node examples/blog-endpoint/server.mjs [--data <folder>] [--port <port>] [--url <address>]
```

It needs Node 22.18 or later and does not start without `BLOG_TOKEN`, a random text of 16 characters or more. It listens on
`127.0.0.1` only (port 8787), and keeps everything in the data folder (default `blog-data`). `--url` is the blog's address for
others, when a server with `https` stands in front of it.

Then, in another terminal with the same `BLOG_TOKEN`, make it a send target and send a doc:

```bash
printf %s "$BLOG_TOKEN" | open-artifacts send targets add my-blog --provider micropub --set endpoint=http://127.0.0.1:8787/micropub --secret-stdin
open-artifacts send targets check my-blog
open-artifacts send <artifact> --to my-blog
```

## Files

| File | What it is |
| --- | --- |
| `server.mjs` | The blog. `createBlog` holds the interface and the pages: its `handle` takes a `Request` and answers a `Response`, as a route of most web frameworks does. `startBlog`, below it, is what Node needs to serve that. |
| `blog-endpoint.test.mjs` | Starts it in a temporary folder and makes every request, the ones it has to refuse included. It also runs the smallest version from the guide. |

What it keeps:

| Path | Holds |
| --- | --- |
| `posts/<slug>/index.md` | Front matter (title, date, draft, tags, summary, cover) and the text as Markdown, for a site generator to build a page from. Publish a draft here with `draft: false`. |
| `posts/<slug>/index.html` | The same text as HTML. The blog shows this one, because rendering Markdown would take a library. |
| `media/` | Pictures and videos, under random names. |
| `keys/` | Which post an `Idempotency-Key` made, so that a request sent twice makes one. |

## Before you use it for a real site

- **It does not clean the HTML it is sent.** It shows each post under a strict `Content-Security-Policy`: no script, form,
  frame or style in it works, and it loads only the blog's own pictures and videos. A real site has scripts and styles of its
  own on that page, so clean the HTML with a sanitizer library of your language, or build the page from the Markdown.
- It has one token, for one author. A site with several people gives each a token of their own, which it can withdraw.
- It reads all posts to list them, holds files in memory while it answers, and never forgets a key. That is fine for an
  example.
- It takes no form-encoded posts and deletes none, and has no sign-in of its own (IndieAuth). Other Micropub apps may ask for
  these. Open Artifacts does not.

## Test

```bash
node --test examples/blog-endpoint/blog-endpoint.test.mjs
```

It is part of `npm test`.
