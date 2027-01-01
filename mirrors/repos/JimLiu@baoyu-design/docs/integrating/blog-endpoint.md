# Adding an endpoint to your site, for docs to be sent to

[中文](blog-endpoint.zh-CN.md)

A [doc](../types/docs.md) can go from its page to your own blog or website ([Sending a doc](../send.md#a-blog-or-website)).
The site needs a small interface for that: a few requests that take files and a post. This page describes it. You can hand
the page to your coding agent as it is:

> Read this page and add the endpoint it describes to my site. Do the recommended level. When it runs, tell me what to enter
> in Open Artifacts and how to check it.

The interface is [Micropub](https://www.w3.org/TR/micropub/), a W3C Recommendation, so other Micropub apps can post to the
same endpoint. Open Artifacts adds one thing of its own, an optional [description](#what-the-site-says-of-itself) of what
your site takes. Some sites speak Micropub already ([below](#sites-that-speak-micropub-already)).

It needs a server that can answer requests. A site that is only built from files (Hugo, Hexo, Astro without a server) has
none: there, [a program on your computer](send-program.md) that writes the post into the site's folder does the same.

## What happens when a doc is sent

```text
1  GET  <endpoint>?q=config            where files go, and what the site takes (kept for 10 minutes)
2  GET  <endpoint>?q=source&url=…      only before an update: is the post still there, was it changed there
3  POST <media endpoint>   file=…      each picture and video   → 201 and its address in Location
4  POST <endpoint>                     the post, or the update  → 201 and its address in Location
5  GET  <endpoint>?q=source&url=…      what the post is now, to compare with next time
```

All requests come from the person's own computer, with your token. No server of Open Artifacts is in between, and no web
page asks, so the endpoint needs no CORS headers.

## The three levels

| Level | What the site does | What it gives |
| --- | --- | --- |
| **Least** | Checks the token. Answers `q=config` with a `media-endpoint`. Takes a file. Makes a post from JSON. | Docs arrive as posts, with their pictures |
| **Recommended** | Keeps `post-status: draft` from readers. Answers `q=source`. Takes `action: update`, and keeps a post's address when its title changes. | A look before it is public. The same post is updated, and changes made on the site are not overwritten without asking |
| **Optional** | [Describes itself](#what-the-site-says-of-itself). Honours `Idempotency-Key`. Has fields of its own. | Pictures in the types and sizes the site takes, a form with only the fields it uses, no post made twice |

One thing is not optional for a site without drafts: [say so](#drafts), or people publish what they meant to look at first.

### The smallest version that works

The least level, for any framework whose routes take a `Request` and answer a `Response`. Serve it at `/micropub` and
`/micropub/media`. `site` is yours: `url` (`https://example.com`), `token` (from an environment variable), `saveFile(bytes)`,
which [tells the type from the bytes and picks the name](#security), and `savePost({title, html, markdown})`. Both answer the
address of what they saved.

```js
import { createHash, timingSafeEqual } from 'node:crypto';

const hash = (text) => createHash('sha256').update(text).digest();
const refuse = (status, error, error_description) => Response.json({ error, error_description }, { status });
const made = (location) => new Response(null, { status: 201, headers: { location } });

export async function micropub(request, site) {
  const token = /^Bearer +(\S+)$/i.exec(request.headers.get('authorization') ?? '')?.[1];
  if (!token) return refuse(401, 'unauthorized', 'Send the token as Authorization: Bearer <token>.');
  if (!timingSafeEqual(hash(token), hash(site.token))) return refuse(403, 'forbidden', 'This token is not accepted.');

  const { pathname, searchParams } = new URL(request.url);
  if (request.method === 'GET') {
    if (searchParams.get('q') !== 'config') return refuse(400, 'invalid_request', 'Only q=config is answered.');
    return Response.json({
      'media-endpoint': `${site.url}/micropub/media`,
      // It publishes every post at once, updates none and takes no videos, so it says that.
      'open-artifacts': { v: 1, properties: [], update: 'none', videos: false },
    });
  }
  if (pathname.endsWith('/media')) {
    const form = await request.formData().catch(() => undefined);
    const file = form?.get('file');
    if (!file || typeof file === 'string') return refuse(400, 'invalid_request', 'One part named file is needed.');
    return made(await site.saveFile(new Uint8Array(await file.arrayBuffer())));
  }
  const body = await request.json().catch(() => undefined);
  const title = body?.properties?.name?.[0];
  const content = body?.properties?.content?.[0];
  if (!title || !content?.html) return refuse(400, 'invalid_request', 'A post needs a name and content.');
  return made(await site.savePost({ title, html: content.html, markdown: content.value }));
}
```

The [example server](#the-example-server) has all three levels.

## The requests

Every request carries the token: `Authorization: Bearer <token>`. Check it before you read anything else of the request.

### `GET ?q=config`: what the site takes

```http
GET /micropub?q=config HTTP/1.1
Host: example.com
Authorization: Bearer 5f0c…
Accept: application/json
```

```http
HTTP/1.1 200 OK
Content-Type: application/json

{"media-endpoint": "https://example.com/micropub/media"}
```

`media-endpoint` is a whole address, `https` as well. It may be on another host, which then gets the same token: Open
Artifacts shows that host to the person in the connection test, and stops when it changes later. Without a
`media-endpoint` a doc with pictures cannot be sent, and of a video only the name goes along.

Ask for the token here too. A connection test only makes this request, so a wrong token is found by it only when you refuse
it. `{}` is a fine answer. Any other JSON of yours may stand beside it, such as `post-types` or `destination`:

- `post-types` that lists `post-status` among the properties of `article` says that the site keeps [drafts](#drafts).
- `"destination": [{"uid": "https://example.com/en", "name": "English"}, …]` with more than one entry gives the form a field
  to choose the blog. The choice comes as `mp-destination`.

### `POST` to the media endpoint: one file

```http
POST /micropub/media HTTP/1.1
Host: example.com
Authorization: Bearer 5f0c…
Content-Type: multipart/form-data; boundary=----b1

------b1
Content-Disposition: form-data; name="file"; filename="picture-9f2c1e07ab34d1c8.png"
Content-Type: image/png

…the bytes…
------b1--
```

```http
HTTP/1.1 201 Created
Location: https://example.com/media/0b7c9a1e-6f0d-4a52-9c55-5a3f3c1d2e90.png
```

Files come one after the other. A file that did not change is not sent again for an update, so keep its address working.
`202` is taken like `201`.

When a send fails after its files went up, the next one uses them. It asks for each address with `HEAD`, without the token, and
sends the file again unless the answer is a `200` with the file's `Content-Type`. The address has to be at the host of your
endpoint or of your media endpoint, or a public one with `https`.

A framework that refuses form posts from another origin (a CSRF check) refuses this request too: it has no `Origin` header.
Exempt this route; the token protects it. Look at your host's limit for the size of a request as well, which can be a few
megabytes, and put what really fits into `maxBytes`.

### `POST`: a new post

```http
POST /micropub HTTP/1.1
Host: example.com
Authorization: Bearer 5f0c…
Content-Type: application/json
Idempotency-Key: "d6b1c1de-52a1-4c55-8f0c-0e6c1f7a3b11"
```

```json
{
  "type": ["h-entry"],
  "properties": {
    "name": ["An endpoint for a blog"],
    "summary": ["Four requests, one afternoon."],
    "content": [
      {
        "html": "<p>The text…</p>\n<figure><img src=\"https://example.com/media/a1.png\" alt=\"Visits a month\"></figure>",
        "value": "The text…\n\n![Visits a month](https://example.com/media/a1.png)\n"
      }
    ],
    "category": ["protocols", "writing"],
    "featured": ["https://example.com/media/cover.jpg"],
    "mp-slug": ["blog-endpoint"],
    "post-status": ["draft"]
  }
}
```

```http
HTTP/1.1 201 Created
Location: https://example.com/posts/blog-endpoint
Content-Type: application/json

{"url": "https://example.com/posts/blog-endpoint", "preview": "https://example.com/posts/blog-endpoint?preview=8c1f…"}
```

- `Location` is needed: it is how the post is found again for an update. The body is not needed. For a draft whose address
  does not open yet, `preview` is an address that shows it, with a key nobody can guess; the person's **Open it** goes there.
  Let that address show the post once it is public too, as the link stays with the person.
- Answer `202` when the post is made a little later, as a site that is built from files does. `Location` is needed then
  too.
- Leave out properties you do not know. The specification asks for that, and it is what lets one doc go to every site.
- `mp-slug` is what the person would like at the end of the address. Clean it, and pick another when it is taken.

### `GET ?q=source&url=…`: the post as it is now

```http
GET /micropub?q=source&url=https%3A%2F%2Fexample.com%2Fposts%2Fblog-endpoint HTTP/1.1
Host: example.com
Authorization: Bearer 5f0c…
Accept: application/json
```

```http
HTTP/1.1 200 OK
Content-Type: application/json
```

```json
{
  "type": ["h-entry"],
  "properties": {
    "name": ["An endpoint for a blog"],
    "summary": ["Four requests, one afternoon."],
    "content": [{ "html": "<p>The text…</p>", "value": "The text…\n" }],
    "category": ["protocols", "writing"],
    "post-status": ["draft"],
    "published": ["2026-12-30T16:00:00Z"],
    "updated": ["2026-12-30T16:00:00Z"]
  }
}
```

Open Artifacts asks this right after a send and again before the next update. When `name`, `summary`, `content` or `updated`
is not what it was, someone changed the post on the site, and the person is asked before it is replaced. So:

- answer with the text **as it is stored now**, with changes made in your own editor in it;
- change `updated` when the post is changed, and only then;
- put nothing into `content` that is different every time, such as addresses signed for an hour.

A post that is not there gets `400` with `invalid_request`, as in the specification, or `404`. An update of it is then not
tried, and the person can make a new one. The specification has a client choose properties with `properties[]=…` too; other
Micropub apps use that.

### `POST` with `action: update`: the same post again

```json
{
  "action": "update",
  "url": "https://example.com/posts/blog-endpoint",
  "replace": {
    "name": ["An endpoint for a blog, second version"],
    "content": [{ "html": "<p>The new text…</p>", "value": "The new text…\n" }],
    "mp-slug": ["blog-endpoint"]
  },
  "delete": ["summary"]
}
```

```http
HTTP/1.1 204 No Content
```

- `replace` puts these values in place of the property's old ones. `delete` as a list takes whole properties away. What is
  not named stays as it is.
- The specification also has `add`, and `delete` as an object (`{"category": ["writing"]}` takes away one tag). Open
  Artifacts sends neither; do them for other apps.
- **Keep the address.** Links to the post are out there, and a new title is no reason to break them. Some sites make a new
  address from a new title; for those, a changed title comes with an `mp-slug` that says the old one. When the address has to
  change all the same, answer `201` with the new one in `Location`.
- An update never carries `post-status`: whether the post is public is decided on the site.

### Errors

A status of 400 or more, and a JSON body:

```json
{ "error": "invalid_request", "error_description": "The picture is larger than 5 MB." }
```

`error` is one of the specification's codes: `unauthorized` (401, no token), `forbidden` (403, the token does not count),
`insufficient_scope` (401, a token without the right to do this) or `invalid_request` (400). The person sees
`error_description` as what your site said, up to 300 characters, so write it for them: what is wrong, and what the limit is.

## What the site says of itself

An object under the key `open-artifacts` in the answer to `q=config`. Other Micropub apps leave it alone. All of it but `v` is
optional. A part that is wrong is left out, and the rest counts.

```json
{
  "media-endpoint": "https://example.com/micropub/media",
  "open-artifacts": {
    "v": 1,
    "label": "My blog",
    "body": "markdown",
    "pictures": { "types": ["image/png", "image/jpeg", "image/webp"], "maxBytes": 5242880, "maxWidth": 2000 },
    "videos": { "types": ["video/mp4", "video/webm"], "maxBytes": 26214400 },
    "titleMax": 120,
    "properties": ["summary", "category", "featured", "mp-slug", "post-status"],
    "update": "replace",
    "idempotency": true,
    "fields": [
      { "name": "series", "label": "Series", "type": "choice", "choices": [{ "id": "notes", "label": "Notes" }] }
    ]
  }
}
```

| Field | Means | When left out |
| --- | --- | --- |
| `v` | The version, `1`. A description with another one is not read | The description is not read |
| `label` | What the target is called, up to 80 characters. The person's own name for it wins | The site's host |
| `body` | Which of the two texts you use. `html`: no Markdown is sent. `markdown`: both are sent, and the person is told what Markdown could not say | Both are sent |
| `pictures` | `types` (of `image/png`, `image/jpeg`, `image/gif`, `image/webp`), `maxBytes`, `maxWidth` in pixels. `types` is needed; a limit you leave out is the usual one. Pictures are converted and made smaller to fit | PNG, JPEG and GIF, up to 2 MB and 2160 pixels wide |
| `videos` | `types` (of `video/mp4`, `video/webm`; needed) and `maxBytes`; `false` when you take none. Videos are never converted: one that does not fit stays behind as its name | Each video is tried, and its name stays where you refuse it |
| `titleMax` | The longest title, in characters | No limit |
| `properties` | Which of `summary`, `category`, `featured`, `mp-slug` and `post-status` you use. The form shows only those. Without `post-status` in the list, you say that you [keep no drafts](#drafts) | The form shows all, and drafts are uncertain |
| `update` | `none`: you take no updates, so every send makes a new post | `replace` |
| `idempotency` | `true`: you honour [`Idempotency-Key`](#a-post-sent-twice) | `false` |
| `fields` | What else the form asks, up to 40 fields: `[{name, label, type, format?, required?, maxLength?, help?, choices?, newOnly?}]`. `type` is `text`, `textarea`, `picture`, `switch` or `choice` (with `choices: [{id, label}]`). `format: "url"` marks a `text` that has to be a web address. `newOnly: true` marks a field that counts only for a new post: an update neither shows nor sends it | No fields of your own |

A field of yours comes in `properties` under its `name`, in an array like every other: a text, a choice's `id`, `true` or
`false` for a switch, the address of the uploaded file for a picture. Its name starts with a letter and has letters, digits,
`-` and `_`, up to 40. It cannot be a name that is taken: `type`, `name`, `content`, `summary`, `category`, `featured`,
`published`, `updated`, `url`, `uid`, `photo`, `video`, `audio`, `post-status`, `h`, `q`, `action`, `access_token`, one that
starts with `mp-`, or a field the form has already: `title`, `digest`, `tags`, `cover`, `slug`, `publish`, `destination`.

**Say what you check.** A post you refuse is refused after its files went up. What the description says is checked before: `titleMax`,
`maxLength`, `required`, and `format: "url"` for a field like the link of the original.

**Name fields as docs do**, and they fill themselves in: a doc's own properties go into the fields of the same name or label
([what is filled in](../send.md#what-is-filled-in-for-you)). Call the link and the title of an original `source-url` and
`source-title`: those are also taken from a line of the text such as `Original: [the title](https://…)`. A `switch` is never
filled in.

The description says how a form looks and what fits. It can ask for nothing else, and is kept for 10 minutes; **Test** asks
again.

## What Open Artifacts sends

| Property | Holds | When |
| --- | --- | --- |
| `name` | The title | New posts; updates when it changed |
| `content` | One object: `html`, and `value` with the same text as Markdown | Always; no `value` when `body` is `html` |
| `summary` | The summary | When filled in |
| `category` | The tags | When there are any |
| `featured` | The cover's address, as your media endpoint gave it | When one is chosen |
| `mp-slug` | The end of the address | When filled in, and with a changed title in an update |
| `post-status` | `draft` or `published` | New posts only; never to a site that says it keeps no drafts |
| `mp-destination` | The `uid` of a blog | New posts only, when there are several to choose from |
| your fields | Always an array | When filled in |

It never sends `photo`, `video` or `audio`: many sites take a post with one of them for a photo or a video post. Pictures and
videos are in the text only. It sends no `published` either: the date is yours.

**The HTML** has the tags alone, for your own style sheet: `h1` to `h6`, `p`, `blockquote`, `hr`, lists, `table` (with merged
cells), `figure`, `img` with `alt`, `width` and `height`, `figcaption`, `a`, `strong`, `em`, `mark`, `code`. No `style`
attribute, no script. The only classes and ids are `class="language-…"` on a code block and those of footnotes. When the
doc's text has headings of the first level, all go one level down, so that `h1` is the post's title. A task is
`<li><input type="checkbox" disabled checked> …`.

**The Markdown** is CommonMark with the tables, task lists and strikethrough of GitHub and `[^1]` footnotes. It has no HTML in
it, which some site generators would drop: a highlight is plain words, and a merged cell has its text in the first of its
cells.

**Charts, diagrams and formulas** come as pictures in both.

**A video** is a file at your media endpoint like a picture. In the text it is always

```html
<video src="https://example.com/media/v1.mp4" controls preload="metadata"><a href="https://example.com/media/v1.mp4">▶ its name</a></video>
```

in HTML, and a link, `[▶ its name](https://example.com/media/v1.mp4)`, in Markdown, which has no videos. A YouTube video is its
still picture and a link.

Besides, Open Artifacts

- sends JSON only, never a form, but for the files;
- follows no redirect, as the token would go along: give the address the endpoint really has, with or without the slash at
  its end;
- asks for `https`, with `http` for this computer only (`localhost`, `127.0.0.1`);
- repeats no request that makes a post, except with an [`Idempotency-Key`](#a-post-sent-twice) you said you honour. Another
  request, such as a file, is sent once more when the connection breaks or you answer `502`, `503` or `504`.

### A post sent twice

When the connection breaks after a new post was sent, nobody knows whether it was made. So each new post comes with an
`Idempotency-Key` header, a key of its own. Remember the key with the post it made, for a day or so. When it comes again, make
nothing and answer what you answered the first time. Say `idempotency: true` once you do that: the same request is then sent
once more, with the same key, when its answer was lost. The header is [a draft of the IETF](https://datatracker.ietf.org/doc/draft-ietf-httpapi-idempotency-key-header/), not yet a
standard.

## What each answer means to the person

| Your answer | What Open Artifacts does |
| --- | --- |
| `201` or `202` with `Location` to a new post | Done, with a link to the post. With `202` it says that the site needs a moment |
| Success without `Location` to a new post, or an answer it cannot read | Says that the post may be there, and to look before sending again |
| `200`, `202` or `204` to an update | Done; the address stays |
| `201` with `Location` to an update | Done; the new address is kept |
| `400` | Says that the site refused it, with your `error_description` |
| `401`, `403` | Says that the token was not accepted, or may not do this |
| `413`, or another refusal of a picture | Stops before the post is made, and says which file it was |
| A refusal of a video (its type, its size, no videos here) | Goes on: the video's name stays in the text, and the result says which were left out |
| `429` | Says to try again later |
| A redirect | Stops, and shows where it points, for the person to correct the address |
| `5xx`, or a broken connection, on a new post | Says that the post may be there, and to look first. Nothing is sent again, but for an `Idempotency-Key` |
| `q=source` does not find a post it found before, or an update gets `404` or `410` | Says that the last one is gone, and offers a new post |
| `q=source` is not what it was | Asks before the post is replaced |

## Drafts

People send a doc to look at it on the site first. Whether that is safe depends on what your site says:

| The site says | How | What a send does |
| --- | --- | --- |
| It keeps drafts | `post-status` in `properties` of its description, or in the standard `post-types` for `article` | Sends `post-status: draft`, unless the person turns on **Publish at once** |
| It keeps none | A description with `properties`, but no `post-status` in it | Sends nothing until the person turns on **Publish at once**, and then without a `post-status` |
| Nothing | Neither of the two | Sends `draft` too, but warns that the post may be public at once |

**A site that ignores `post-status` publishes at once.** It breaks no rule by that, as unknown properties are to be ignored,
and nobody notices before the post is out. If yours does that, say so: `"properties": ["summary", "category"]`, with only what
you use.

A draft is kept from everyone but its author: not in lists, feeds, the sitemap or search, and `404` at its address without a
session or the preview key.

## Security

- **Clean the HTML** before you store or show it, with a sanitizer library, as you would clean a comment. It was written by a
  person or an agent somewhere else, and the token is the only thing that says it is yours. Allow the tags
  [above](#what-open-artifacts-sends), `video` with its `src` on your own media address, the disabled checkbox, and
  `class="language-…"`. Or build the page from the Markdown, with raw HTML turned off.
- **The token** is long and random (`openssl rand -hex 32`), made for this use only, and can be withdrawn without changing
  your password. Keep it in the environment or your host's secrets, not in the repository. Compare it in constant time. Take
  it from the header only, and keep it out of logs.
- **Tell a file's type from its first bytes**, not from its name or its `Content-Type`. Take pictures and videos only. An SVG
  or an HTML file opened on your main domain can run a script there, so refuse both; Open Artifacts sends neither. Pick the
  file's name yourself, a random one. Serve files with `X-Content-Type-Options: nosniff`, on a domain of their own if you have
  one.
- **Never use a name from outside as a path.** That goes for `mp-slug`, a title and a file's name.
- **Limit sizes** before you read a body whole. The two texts together have at most 8 MB.
- **`https` only.** The token goes with every request.
- **Fetch no address** that comes in a request. The pictures are at your media endpoint already.

## Try it

Set the site up as a send target. In Open Artifacts, open **Settings → Send targets → Add a target**, choose **Blog or
website**, and give the endpoint's address and the token. Or in a terminal:

```bash
open-artifacts send targets add my-blog --provider micropub --set endpoint=https://example.com/micropub --secret-env BLOG_TOKEN
open-artifacts send targets test my-blog
open-artifacts send targets check my-blog
```

`--secret-env` keeps only the variable's name: the daemon reads it from its own environment each time. With `--secret-stdin`
the token is read from standard input and kept in this computer's key store. Setting a target up is for a person: inside an
agent's session these commands are refused, so an agent asks you to run them.

**`test`** asks for `q=config` and leaves nothing behind. It says the site's name, where files go and whether it keeps drafts.
It cannot say whether the token may post.

**`check`** is for you who made the endpoint. It uploads files, makes a post whose title says that it is a test, reads it,
updates it, and prints one line a step: passed, not supported, or wrong, and what it saw. **It leaves that post on the site**;
delete it there. On a site that does not say it keeps drafts, the post may be public, so it stops unless you add `--publish`.

| Step | Looks at |
| --- | --- |
| `config` | The answer to `q=config`, and the description in it |
| `token` | Whether a wrong token is refused |
| `picture`, `video` | A small file at the media endpoint, and whether its address opens |
| `create` | The new post, and its `Location` |
| `draft` | Whether the draft is kept from readers |
| `source` | Whether `q=source` gives back what was sent |
| `update` | Whether an update changes the post |
| `address` | Whether the address stays when the title changes |
| `missing` | The answer about a post that does not exist |

Then send a real doc: `open-artifacts send <artifact> --to my-blog`.

## The example server

[`examples/blog-endpoint`](../../examples/blog-endpoint/README.md) is a small blog in one Node file, without dependencies. It
does all three levels, keeps each post as a folder with `index.md` and `index.html`, and has a test that makes every request on
this page. Run it on your computer to see what arrives:

```bash
BLOG_TOKEN=$(openssl rand -hex 32) node examples/blog-endpoint/server.mjs
```

## Sites that speak Micropub already

These need no code. What follows was read in their source or documentation in December 2026; Open Artifacts has not been
tested with them.

| Site | Endpoint and token | Good to know |
| --- | --- | --- |
| **WordPress** with the [Micropub](https://wordpress.org/plugins/micropub/) and [IndieAuth](https://wordpress.org/plugins/indieauth/) plugins | `https://<site>/wp-json/micropub/1.0/endpoint`. IndieAuth gives the token, which has to allow creating, updating and media | It keeps drafts but does not say so, so you are warned. It leaves out `post-status` in an update. Files over PHP's upload limit are refused, 2 MB where nobody changed it |
| [**Indiekit**](https://getindiekit.com/) | `https://<site>/micropub`, and a token it makes for you | It says that it keeps drafts. It answers `202`: the post is there once your site is built. It takes videos only when the video post type is set up |
| [**Micro.blog**](https://micro.blog/) | `https://micro.blog/micropub`, and an app token from your account | Only its help pages were read. It has drafts and gives a `preview` address. Whether it takes HTML as `{"html": …}` and videos is not known |

## Also

- [Sending a doc](../send.md): the same from the side of the person who sends.
- [Writing a program to send docs with](send-program.md): for a site without a server, or a service that will never speak
  Micropub.
- [Micropub](https://www.w3.org/TR/micropub/) and its [extensions](https://indieweb.org/Micropub-extensions) (`post-status`,
  `mp-slug`, `mp-destination`).
