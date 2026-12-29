# Sending a doc to WeChat, Feishu or Google Docs

[中文](send.zh-CN.md)

A [doc](types/docs.md) can go from Open Artifacts into

- the **drafts of a WeChat Official Account**, text, pictures and cover included, for you to look over and publish there;
- **Feishu** or **Lark**, as a new doc in your own space or a folder you choose;
- **Google Docs**, as a doc in your Drive, which a later send can update;
- **a program of your own**, which gets the doc as a file ([how to write one](integrating/send-program.md)).

Each place is a **send target**. You set one up once, then send to it from the doc's page. It is one way: what someone
changes on the other side does not come back.

## Send a doc

1. Open the doc and choose **Share → Export**. Under **Send to** is a row for each of your targets. **More formats and
   apps** lists the services you have not set up yet: **Connect** opens Settings with that service chosen, and **Add a
   target…** opens it for a program of your own.
2. Choose the target. Pick the tab, check the title, and fill in what the target asks for (for WeChat: author, summary,
   cover, original link, whether comments are open and for whom).
3. When this doc was sent there before, choose between updating that one and making a new one. Feishu always makes a new
   one.
4. Send. The panel shows each step, and at the end the link and what did not come along. You can close it meanwhile, or
   cancel.

An update **replaces the whole text** there, with whatever was changed in it by hand.

From a terminal:

```bash
open-artifacts send <artifact> --to <target>
open-artifacts send <artifact> --to <target> --tab "Part 2" --title "A shorter title" --new
open-artifacts send <artifact> --to <target> --field author=Lin --field cover=cover.png --field fansOnly=true
```

### Ask your agent to send it

Give your agent the doc link and say where to send it. It checks the targets set up on this computer first. If you
connected several accounts, name the one to use.

> Put this doc in my WeChat drafts. Author Lin, make a cover for it, and let only followers comment.

The agent puts the doc in the account's drafts itself, whatever the [agent permissions](settings.md#agent-permissions) are:
nothing is published, and you check and publish it there. It can set all that the form has: title, author, summary, cover
(a picture of the doc, or one it made or has as a file), original link, comments. When the doc was sent there before, it
updates that draft, or makes a new one if you say so.

To Feishu, Google Docs or a program of your own, an agent sends only once you let it. Turn on **Let agents send here** for
that target, in **Settings → Send targets** or at the end of its form on the Export page. From then on the agent sends there
itself when you ask it to. It is off for every target until you turn it on, and you can turn it off again. Changing the
target to another account or program turns it off too. In a terminal of your own:

```bash
open-artifacts send targets set gdocs --agent-may-send on
```

[Allow sharing or Full access](settings.md#agent-permissions) lets agents send to every target. Without either, the agent
opens the Export page, and you press the button. No agent can add or change a target, turn this on, see a key or sign in.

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
| A video | Its still picture and its address. |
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

## What stays on this computer

- **Keys** are in `send.json` in the Open Artifacts home folder (`~/.agents/open-artifacts`), and **sign-ins** in
  `send-tokens.json`. Only your user account may read them. Settings shows at most the last four characters of a key.
- You can write `${NAME}` in place of a key: it is then read from that environment variable and not kept in the file.
- **What was sent**, for the next update, is in `send/`: the title, what you filled in and the doc's id at the service. It
  is not in the artifact's folder, so it does not go along when you share or pack that.
- The doc goes straight from this computer to the service (or through your own proxy). No server of ours is in between,
  and nothing about it is counted in the [statistics](statistics.md).
- Removing a target deletes its keys, its sign-in and its records. What was sent stays at the service. For Google and
  Feishu you can also take the app's access away in your account there.

## When something goes wrong

| What it says | What to do |
| --- | --- |
| **The address is not on the allow-list** (WeChat) | Add the address it shows to API IP 白名单, then try again. |
| **The keys were not accepted** | Copy them again. An AppSecret that was reset or frozen no longer works. |
| **The account may not use this** (WeChat 48001) | Look under the account's API permissions on the developer platform. Drafts and pictures have to be allowed, which depends on the kind of account and whether it is verified. |
| **The app lacks a permission** (Feishu) | Add the three permissions, publish a version of the app, then sign in again. |
| **The Google Drive API is not turned on** | Turn it on in the project of your client, wait a minute, and try again. |
| **You are not signed in**, or the sign-in has ended | Sign in again in Settings. With Google, every 7 days means that the app is still in testing. |
| **A cover is needed** (WeChat) | Choose a picture. |
| **Too long**, or too large | Shorten it, or send one tab at a time. |
| **The one from last time is gone** | It was published or deleted. Send a new one. |
| **It was changed there since** (Google) | Look at it first. Then replace it all the same, or send a new one. |
| **The folder is not there** (Feishu) | Check the folder in Settings, and that you may add files to it. |
| **The connection broke, and it may have arrived all the same** | Look at the service before you send again, or you may have it twice. Open Artifacts does not repeat it by itself. |
| **Too many calls** | Wait a minute. When the day's calls are used up, wait until tomorrow. |
| Charts or diagrams are missing, or a diagram or formula arrived as its source | Install Chrome on this computer and send again. |
