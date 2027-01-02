# Sending a doc to WeChat, Feishu, Google Docs or your blog

[中文](send.zh-CN.md)

A [doc](types/docs.md), or [the article part of a page](#send-a-page), can go from Open Artifacts into

- the **drafts of a WeChat Official Account**, text, pictures and cover included, for you to look over and publish there;
- **Feishu** or **Lark**, as a new doc in your own space or a folder you choose;
- **Google Docs**, as a doc in your Drive, which a later send can update;
- **your own blog or website**, as a draft or a public post, which a later send can update. The site has to speak Micropub, as
  WordPress does with a plugin; a site of your own can [add it](integrating/blog-endpoint.md);
- **a program of your own**, which gets the doc as a file ([how to write one](integrating/send-program.md)).

Each place is a **send target**. You set one up once, then send to it from the doc's page. It is one way: what someone
changes on the other side does not come back.

## Send a doc

1. Open the doc and choose **Share → Export**. Under **Send to** is a row for each of your targets. **More formats and
   apps** lists the services you have not set up yet: **Connect** opens Settings with that service chosen, and **Add a
   target…** opens it for a program of your own.
2. Choose the target. Pick the tab, check the title, and fill in what the target asks for (for WeChat: author, summary,
   cover, original link, whether comments are open and for whom; for a blog: summary, tags, cover and whether to publish).
3. When this doc was sent there before, choose between updating that one and making a new one. Feishu always makes a new
   one.
4. Send. The panel shows each step, and at the end the link and what did not come along. You can close it meanwhile, or
   cancel.

An update **replaces the whole text** there, with whatever was changed in it by hand.

A field for a link takes a web address only. The form says so as soon as you leave the field, before anything is uploaded.

If a send to WeChat or a blog fails, or you cancel it, the pictures and videos that are there already are used by the next
one: only what is missing is uploaded. The form says how many there are. They are remembered for a week.

### What is filled in for you

The form starts with what you sent there last time. For the rest it looks at what the doc says of itself, and says **Filled
in from what it says.** under the field. What you type instead is what is sent.

- **The original of a translation.** A line near the top or at the end that starts with `Original:` (or 原文, 原文链接, 원문,
  Artigo original) and has a link fills in the original's link and title.
- **Properties.** A doc can hold tags, a summary, a section and more, each under a name. Ask your agent to set them: *Give
  this doc the tags notes and tools, and the section Translations.* A Markdown file that you import as a new doc brings its front matter
  along.

A property goes into the field of the same name, or with the same label: `section` or `Section`. Capitals, spaces, `-` and
`_` make no difference. A summary is also found under `description` and `excerpt`, tags under `keywords`, the link of the
original under `source-url`. For a list to choose from, the property is the name of a choice.

A switch is never filled in: no doc can turn on **Publish at once**.

From a terminal:

```bash
open-artifacts send <artifact> --to <target>
open-artifacts send <artifact> --to <target> --tab "Part 2" --title "A shorter title" --new
open-artifacts send <artifact> --to <target> --field author=Lin --field cover=cover.png --field fansOnly=true
open-artifacts send <artifact> --to my-blog --field tags="notes, writing" --field publish=true
```

### Ask your agent to send it

Give your agent the doc link and say where to send it. It checks the targets set up on this computer first. If you
connected several accounts, name the one to use.

> Put this doc in my WeChat drafts. Author Lin, make a cover for it, and let only followers comment.

The agent puts the doc in the account's drafts itself, whatever the [agent permissions](settings.md#agent-permissions) are:
nothing is published, and you check and publish it there. It can set all that the form has: title, author, summary, cover
(a picture of the doc, or one it made or has as a file), original link, comments. When the doc was sent there before, it
updates that draft, or makes a new one if you say so.

To Feishu, Google Docs, a blog or a program of your own, an agent sends only once you let it. Turn on **Let agents send here** for
that target, in **Settings → Send targets** or at the end of its form on the Export page. From then on the agent sends there
itself when you ask it to. It is off for every target until you turn it on, and you can turn it off again. Changing the
target to another account or program turns it off too. In a terminal of your own:

```bash
open-artifacts send targets set gdocs --agent-may-send on
```

[Allow sharing or Full access](settings.md#agent-permissions) lets agents send to every target. Without either, the agent
opens the Export page, and you press the button. No agent can add or change a target, turn this on, see a key or sign in.

### Send a page

A [page](types/page.md) can be sent when it has an **article part**: one element of its `index.html` marked with
`data-oa-article`. It is made for long WeChat articles with animated SVG. Ask your agent for one: *Make a page with an
animated long article for my Official Account about how tides work.*

- Only that part goes along, as it is once the page's own scripts have written it. Buttons and notes around it stay here.
- Its title, summary and cover can be named on the element (`data-title`, `data-digest`, `data-cover`). They fill in the form.
- It needs Chrome, Chromium or Edge on your computer. Without one, or without an article part, a page has no **Send to**.
- An empty part, or one that the page is still writing after 10 seconds, is not sent, and you are told so.
- WeChat takes it as it is, and so do a blog and a program that takes an [article](integrating/send-program.md#pictures-article).
  Feishu and Google Docs take docs only.

## WeChat Official Account

### Set it up

1. Sign in to the [WeChat developer platform](https://developers.weixin.qq.com/platform/) and open the account under
   我的业务 → 公众号 (My business → Official Account). Copy its **AppID**. Make an **AppSecret** under 开发密钥
   (Development keys) and copy it: WeChat shows it once.
2. In Open Artifacts, open **Settings → Send targets → Add a target**, choose **WeChat Official Account**, and paste both.
3. Press **Test**. The first time it usually answers that an IP address is not on the allow-list, and shows the address.
   Add that address to the account's **API IP 白名单** (API IP allow-list) on the developer platform, and test again.
4. **It works** means that the keys and the address are accepted. The test only asks WeChat for a token. It makes nothing
   and changes nothing.

A home connection gets a new address now and then. The next send then says so, with the new address to add. If you have a
proxy with a fixed address, put it in **API address**: it has to be `https`, and it sees your AppSecret, so use only your
own.

### What arrives

A draft on [mp.weixin.qq.com](https://mp.weixin.qq.com/), under the drafts. **Nothing is ever published.** Look at it
there, best on your phone, then publish it yourself.

WeChat takes no links to other sites and only some formatting, so a few things change on the way:

| In the doc | In the draft |
| --- | --- |
| A link to another site | Its words with a number, and the address in a list at the end. Links to other WeChat articles and albums stay; when WeChat refuses one (the article was deleted, say), the address is written after the words instead. |
| A chart, a diagram, an SVG, a cropped picture | A PNG on white. Charts and drawings are drawn large (usually 2160 pixels wide), as WeChat itself shows pictures at 1080 at most. This needs Chrome on your computer; without it they are left out. |
| Other pictures | Uploaded to WeChat, made smaller when they are over 1 MB or wider than 2160 pixels. |
| A video | A YouTube video: its still picture and its address. A video you uploaded: its name. WeChat takes videos on its own site only. |
| A code block in Mermaid or LaTeX | A picture of the diagram or formula, drawn as large as a chart. This needs Chrome on your computer too; without it, or when the source has a mistake, the source is sent. |
| A formula in a sentence | A picture in the same place in the line, as large as the words around it and in their colour. It needs Chrome too; without it, the LaTeX is sent. |
| A code block in CSV or Markdown | A table, or formatted text. |
| Other code | Its lines and indents as they are. Lines wider than the phone scroll sideways. |
| A table | A table. One too wide for a phone scrolls sideways, so that its columns stay readable. |
| Checkboxes | ☑ and ☐ |
| Footnotes | Notes at the end. |
| Links within the doc | The words, without the link. |
| A table of contents | Not sent, nor a heading that only names it. |
| A date | Written in the doc's language. |
| You, in the line under the title, when your computer has no name for you | Left out: `@You` means nothing to a reader. |
| Open suggestions, comments, unfinished sections | Not sent. |

The panel lists what was left out, and how many diagrams and formulas went as their source. Readers' comments under the article are something else: **Open comments** is on unless
you turn it off, **Only followers can comment** is off unless you turn it on, and a doc keeps your choice the next time you
send it. If your account cannot have comments, the draft is
made without them and the panel says so.

#### From a page

The article part keeps its inline styles and its SVG, which WeChat shows moving. It is not redrawn as a picture.

- Pictures in it, in the SVG and in a background are uploaded, and their addresses replaced. They have to be PNG or JPEG
  files of up to 1 MB in the page's folder or its uploads: unlike a doc's, they are not converted or made smaller. One that does
  not fit stops the send, which names it.
- WeChat removes part of what a page can do, such as style sheets, scripts, gradients, filters and everything that refers to
  an `id`. Your agent's check of the page (`article`) lists such parts beforehand. A page with some left is sent all the
  same, and the result says that WeChat does not keep everything.
- After the draft is written, Open Artifacts **reads it back** and counts its animations and the pictures in its SVG. When
  some are missing, the panel says which kind and how many. When it cannot be read
  back, the draft is there all the same, and the panel says that it could not be checked.
- Links go as a doc's do: words, with the addresses at the end.

**The cover** is the picture you choose, or the first one in the text that isn't a formula. WeChat takes no article without a cover, so a doc
with no picture needs one. While the cover stays the same, an update uses the copy WeChat already has.

**Limits:** title 64 characters, author 16, summary 120, text up to 50,000 characters and under 1 MB with its formatting.
A doc over a limit is not sent, and you are told by how much. Nothing is cut off without a word.

**An update** changes the same draft. Once a draft is published or deleted it cannot be updated: send a new one.

**What only WeChat's own site sets:** marking the article as original, rewards, albums, mass sending and the time to publish.
WeChat gives programs no way to set them on a draft, so do it there when you publish.

## Feishu and Lark

Feishu docs belong to whoever makes them, so you sign in, and the docs are yours. You need an app of your own there, once.

1. In the [Feishu developer console](https://open.feishu.cn/app) (Lark: [open.larksuite.com](https://open.larksuite.com/app)),
   create a custom app. Copy the **App ID** and **App Secret** from its page of credentials.
2. Under **Permissions**, add `docs:document:import`, `docs:document.media:upload` and `offline_access`.
3. In Open Artifacts, open **Settings → Send targets → Add a target**, choose **Feishu / Lark** and your region, paste the
   two, and save. A **callback address** appears, like `http://localhost:4800/api/open-artifacts.send.callback`.
4. Add exactly that address in the console, under **Security Settings → Redirect URLs**. If there is a switch for
   refreshing `user_access_token` on that page, turn it on.
5. Publish a version of the app. An administrator of your organization may have to approve it.
6. Back in Settings, press **Sign in** and allow the app in the browser that opens.

To put the docs in a folder, copy the last part of the folder's address into **Folder**.

Feishu turns a Word file into a doc, up to 20 MB. **Every send makes a new doc**; the ones from before stay as they are.
What Feishu could not take, such as too large a table, is listed at the end.

## Google Docs

You need an OAuth client of your own at Google, once. It is free.

1. In the [Google Cloud console](https://console.cloud.google.com/), create a project and turn on the
   [Google Drive API](https://console.cloud.google.com/flows/enableapi?apiid=drive.googleapis.com) in it.
2. Open **Google Auth platform** and answer its questions. For **Audience**, choose **External** (or **Internal**, when
   the project belongs to your company's Workspace).
3. Under **Clients**, create a client of the type **Desktop app**. Copy its **client ID** and **client secret**. A desktop
   client needs no redirect address registered.
4. Under **Audience**, add yourself as a test user, or publish the app. While it is in testing, Google ends every sign-in
   after 7 days.
5. In Open Artifacts, open **Settings → Send targets → Add a target**, choose **Google Docs**, paste the two, and save. Then
   press **Sign in**. Google may warn that it has not verified the app. The app is your own.

The sign-in is only for files that Open Artifacts made. It cannot see the rest of your Drive.

Google turns a Word file of up to 50 MB into a doc. **An update** replaces the text of the same doc, so its link stays the
same. If someone edited it since your last send, you are asked first. If it is in the trash or deleted, send a new one.

## A blog or website

A doc can become a post on a site that speaks [Micropub](https://www.w3.org/TR/micropub/), an open standard for posting to
your own site. WordPress does with two plugins, and Indiekit and Micro.blog do
([what is known of them](integrating/blog-endpoint.md#sites-that-speak-micropub-already)). For a site you made yourself, hand
[Adding an endpoint to your site](integrating/blog-endpoint.md) to your coding agent. A site that is only built from files, with
no server, can use [a program of your own](integrating/send-program.md) instead.

### Connect your site

1. Get two things from the site: the address of its Micropub **endpoint**, and a **token** that may add and change posts and
   upload files.
2. In Open Artifacts, open **Settings → Send targets → Add a target**, choose **Blog or website**, and paste both. The address
   has to be `https`; `http` works for this computer only.
3. Press **Test**. It says the site's name, where pictures and files go, and whether the site keeps drafts. It leaves nothing
   there. Whether the token may post shows only when you send.

Some sites take files at another host, which then gets the token too. The test shows that host. When it changes later, the send
stops until you have looked and tested again.

### What the form asks

| Field | |
| --- | --- |
| Title | The doc's title, unless you change it |
| Summary | The first words of the text, unless you write one |
| Tags | Separated by commas |
| Cover | A picture of the doc or a file. It can be left out |
| Address name | The end of the post's address. The site picks one when it is empty |
| Blog | Which blog it goes to, when the token has several |
| Publish at once | Off until you turn it on, for each new post again |

A site can say which of these it uses, and ask for more of its own, such as a series. The form then shows just those.

### Drafts and publishing

A new post goes there **as a draft**, unless you turn on **Publish at once**. What that means depends on the site:

- **It says that it keeps drafts**: the post waits there, and the link opens it where the site can show it to you.
- **It says that it keeps none**: nothing is sent until you turn on **Publish at once**.
- **It says nothing**, as WordPress does although it keeps drafts: the form warns you that the post may be public at once. Open
  it after the first send and look.

An update never publishes a post or takes it back. Do that on the site.

### Update a post

Sending the doc again updates the same post, and its address stays. Pictures and videos that did not change are not uploaded
again. If the post was **changed there since** your last send, you are asked before it is replaced. That may be no more than
that you published it, or changed a tag: many sites count this as a change. If the post is gone, send a new one.

### What arrives

The text goes there without colours, fonts and sizes, so that it looks like the rest of your site. The site gets it as HTML and
as Markdown and uses the one it wants.

| In the doc | In the post |
| --- | --- |
| Headings | Headings. If the text has some of the first level, all go one level down: the first is the post's title. |
| Bold, italic, strikethrough, code, links | The same |
| Colours, fonts, sizes, alignment | Not sent |
| A highlight | A highlight in HTML, plain words in Markdown |
| A picture | Uploaded to the site, with its description and caption, made smaller when the site asks for that: 2 MB and 2160 pixels wide unless it says otherwise |
| A chart, a diagram, a formula, an SVG, a cropped picture | A picture. This needs Chrome on your computer |
| A video you uploaded (MP4, WebM) | The file goes along and plays in the post (in Markdown it is a link). It is sent as it is, not made smaller. When the site refuses it, its name stays in the text, and the result says so |
| A YouTube video | Its still picture and a link |
| A code block | A code block with its language |
| Checkboxes | Checkboxes |
| A table | A table. Markdown has no merged cells: the text is in the first of them, the others are empty |
| Footnotes | Footnotes |
| A date, a mention, a dropdown | Its words |
| Links within the doc | The words, without the link |
| A table of contents, comments, open suggestions, unfinished sections | Not sent |

Your site may clean the HTML and take out more. If a picture cannot be uploaded, the send stops before the post is made.
Pictures that were uploaded by then stay on the site, and the next send uses them.

## What stays on this computer

- **Keys** are in this computer's own key store when it has one (the keychain on a Mac), and `send.json` in the Open
  Artifacts home folder (`~/.agents/open-artifacts`) names them; else they are in that file
  ([where your keys are kept](settings.md#where-your-keys-are-kept)). **Sign-ins** are in `send-tokens.json`. Only your
  user account may read these files. Settings shows at most the last four characters of a key.
- You can write `${NAME}` in place of a key: it is then read from that environment variable and not kept here.
- **What was sent**, for the next update, is in `send/`: the title, what you filled in and the doc's id at the service. It
  is not in the artifact's folder, so it does not go along when you share or pack that. After a send that failed, the
  addresses of the files it uploaded are there too, for a week.
- The doc goes straight from this computer to the service (or through your own proxy). No server of ours is in between,
  and nothing about it is counted in the [statistics](statistics.md).
- **A blog's token** goes to two addresses only: the endpoint you gave, and the one the site says it takes files at. A redirect
  is never followed.
- Removing a target deletes its keys, its sign-in and its records. What was sent stays at the service. For Google and
  Feishu you can also take the app's access away in your account there.

## When something goes wrong

| What it says | What to do |
| --- | --- |
| **The address is not on the allow-list** (WeChat) | Add the address it shows to API IP 白名单, then try again. |
| **The keys were not accepted** | Copy them again. An AppSecret that was reset or frozen no longer works. |
| **The token was not accepted** (a blog) | Copy it again. If it is right, it may lack a permission: adding posts, changing them, or uploading files. |
| **The address is not a Micropub endpoint**, or it points somewhere else (a blog) | Check the endpoint's address in Settings. The home page of the site is not it. A slash too many at the end can be enough; the message shows where the address points. |
| **The account may not use this** (WeChat 48001) | Look under the account's API permissions on the developer platform. Drafts and pictures have to be allowed, which depends on the kind of account and whether it is verified. |
| **The app lacks a permission** (Feishu) | Add the three permissions, publish a version of the app, then sign in again. |
| **The Google Drive API is not turned on** | Turn it on in the project of your client, wait a minute, and try again. |
| **You are not signed in**, or the sign-in has ended | Sign in again in Settings. With Google, every 7 days means that the app is still in testing. |
| **A cover is needed** (WeChat) | Choose a picture. |
| **A field has to be a web address** | Put in the whole address, with `https://`, or leave the field empty. |
| **Too long**, or too large | Shorten it, or send one tab at a time. For a file a blog does not take, raise the site's limit for uploads: PHP's is 2 MB until someone changes it. |
| **The one from last time is gone** | It was published or deleted. Send a new one. |
| **It was changed there since** (Google, a blog) | Look at it first. Then replace it all the same, or send a new one. |
| **The folder is not there** (Feishu) | Check the folder in Settings, and that you may add files to it. |
| **The connection broke, and it may have arrived all the same** | Look at the service before you send again, or you may have it twice. Open Artifacts does not repeat it by itself. |
| **Too many calls** | Wait a minute. When the day's calls are used up, wait until tomorrow. |
| Charts or diagrams are missing, or a diagram or formula arrived as its source | Install Chrome on this computer and send again. |
