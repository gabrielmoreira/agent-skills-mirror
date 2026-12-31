# The library page and its folders

[中文](library.zh-CN.md)

The library page is where your artifacts are listed: Open Artifacts' home page (`open-artifacts open`, or the daemon's
address `http://127.0.0.1:<port>/`), the home tab of Open Artifacts Desktop, the library in DeepSeek Harness, and the
home page of a [site you run](hosting.md) are the same page. This guide covers **folders**, the
way to sort a long list of artifacts into places, on your computer and [on a site](#folders-on-a-site), where a folder
can also be shared with other people. For the page's **Settings** tab see [Settings](settings.md#settings-on-the-home-page);
for its **Templates** tab and the line of templates over your artifacts, see [Templates on the home
page](custom-types.md#templates-on-the-home-page). In a narrow side panel the page lays itself out differently: see [In a
side panel](#in-a-side-panel).

In a browser, the library, Settings and the toolbar around each artifact follow the browser language.
Portuguese (`pt`, including `pt-BR` and `pt-PT`) uses Brazilian Portuguese, Chinese (`zh`) uses Simplified Chinese,
Korean (`ko`) uses Korean, and other languages use English. An editor opens in the browser's language too, when it has it: Slides, Design, Data,
Whiteboard and Motion include Chinese, Portuguese and about thirty other languages; Design systems include Simplified
and Traditional Chinese, Portuguese and nine others. Docs includes Simplified Chinese, Korean and Brazilian Portuguese;
Sheets includes Simplified Chinese and Korean.

To use another language than the browser's, choose it in **Settings → Language**: English, Simplified Chinese,
Brazilian Portuguese or Korean, for the home page, the toolbar and the editors. On your computer it is also `open-artifacts config
set language zh-CN` (`config unset language` follows the browser again); on a site, the browser remembers it. To open
one artifact in any language its editor has, add `?lang=ja-JP` to its address: the toolbar follows it too, in English
when it has no words in that language. Your content stays as written.

In an app that shows these pages and has a language of its own, they follow the app's language, over this setting and the
browser's. Settings then has no **Language**: switch it in the app.

## What a folder is

A library folder is a way to organize the list. It is **not** a folder on your disk.

- Putting an artifact in a folder, moving it, or deleting the folder moves, renames and deletes no file. An artifact's
  files stay where they were made (see [where a new artifact goes](settings.md#where-a-new-artifact-goes)), so a path an agent holds stays good.
- An artifact is in one folder, or in none. Folders go inside folders.
- The folders live in `folders.json` in your Open Artifacts home (`~/.agents/open-artifacts/`, or
  `$OPEN_ARTIFACTS_HOME`); each artifact's own record says which folder it is in. Neither is in the artifact's folder,
  so an export or a copy of an artifact carries no folder. (On a site the site keeps them: see [Folders on a
  site](#folders-on-a-site).)

Elsewhere in these docs "an artifact's folder" means its folder on disk. This page says **library folder** (or just
folder) for the ones the library page makes.

## Rename an artifact

On the home page or in a folder, open the card's **More actions → Rename**. You can also rename an open artifact
from its title menu. The name changes in the library and in the editor, including the default name for exports.
The folder on disk, the address and the links you shared stay the same. A locked document must be unlocked first.

For a [page](types/page.md), the library keeps the name you choose without editing the HTML. A later change to
the page's `<title>` can name it again. Editing the body alone keeps your name.

## Duplicate an artifact

On your computer, open the card's **More actions → Duplicate**, on the home page or in a folder. The list stays where it
is and shows the copy, and a notice offers to **Open** it. The title menu of an open artifact has **Duplicate** too, which
opens the copy.

- The copy is named "Copy of …" (a doc: "… (copy)"), and its files are copied into a folder of their own beside the
  original's, so changing one leaves the other as it is.
- It is in the same library folder, keeps the template and the thumbnail of the original, and belongs to the same agent
  session. It is not pinned, and what the original is shared as stays the original's: share the copy on its own. In a
  library folder that is shared, it is part of what the folder shares, as anything you make there is.
- The version history and the exported files are not copied.

A site's library page has no **Duplicate**.

## The picture on a card

Until an artifact has a picture, its card shows a drawing of its type.

- **The first picture is taken for you**, of what the artifact shows when it opens: the first slide, the first artboard,
  a film's first frame, the top of a doc or a page. Open Artifacts Desktop and the DeepSeek Harness app take it out of
  sight, without opening the artifact, once it has gone about a minute without a change. A library page in a browser
  takes none.
- **An artifact with nothing in it gets none**, nor does one that does not open, or a page with only a line or so on it.
  It gets its picture once there is something to show. A blank picture that an earlier version took counts as none.
- **It then stays.** Changing the artifact does not change its picture.
- **You change it**: open the artifact, then **Edit thumbnail** in its title menu (see [Title and
  thumbnail](sharing.md#title-and-thumbnail)). In a design, **Set as thumbnail** in an artboard's menu, and in a film,
  the one under **More (⋯)**, also have a new picture taken.

A page can name [its own picture](types/page.md), which is used instead.

**On a site**, a card has the picture its page names, light and dark, and follows it when the page is written again: a
library that is open shows the new one by itself. A site takes no pictures, and does not get the ones taken or picked on
a computer, so every other artifact has the drawing of its type there. Only people who can open a page get its picture.

## The home page

Your artifacts start near the top. What you can start is in the **New** menu, and a line of templates sits between the
two.

- **New**, at the right of the tabs, lists the built-in types (Open Artifacts Desktop groups them by how they start: the
  ones you write yourself, then the ones an agent builds). Point at a type to read what it makes. Under them
  **Templates** opens a list of the ones you installed and your own, the ones you used last first, ending with
  **Browse templates…** (with none installed, **Browse templates…** is in the menu itself); then come **New folder** and
  **Import from link…**. In a folder, **New** makes things in that folder.
- **Templates** is one line: first the templates on this computer (the ones you installed and your own, the ones you
  used last first), then, after a rule, the official marketplace's templates you have not installed. Click one to start
  it; one that asks nothing at its start shows its details instead. A blue dot means an update is available. Point at
  one to read what it is for, whether it is official or installed, and how often it was installed. When there are more
  than fit, **‹** and **›** beside **Browse all templates →** move the line (a trackpad scrolls it too). With nothing to
  show, the line is left out.
- **Your artifacts**, with how many there are (or how many a filter or a search leaves, "3 of 23"), has the library's
  search, [**Select**](#select-several-artifacts), **Sort and filter** and the list or grid switch at its right; **New**
  stays at the top. A folder's page has them in its own heading. An empty library has a **New** button of its own.

## Local copies

An artifact shared live to a site can be worked on as a [local copy](sharing.md#a-local-copy-on-your-computer) that syncs
with the site. On the library page of your computer and in Desktop:

- **Live editing** on a card or row: it opens on the site, and your changes go straight there. A card without it opens
  on this computer.
- **A mark** on a local copy's card or row says when there is something to know: a cloud with an arrow and a number, so
  many changes here that are not on the site yet; a warning sign, both sides changed the same thing, this computer is
  signed out of the site, or the last sync failed. Point at it to read which. Open the artifact to settle it. No mark:
  nothing waits here.
- **Sync all local copies**, the round arrow beside the search, syncs every one now and says how it went. It is there when
  you have a local copy.
- **A card's menu** has **Sync now** and **Work live** for a local copy, and **Work on a local copy** for one you work on
  live. **Only live** there means that the site needs an update first, as some do for Docs and Sheets. Each time you
  open the menu the site is asked again, so once it was updated **Only live** goes away, at most 15 seconds later.
- **In Desktop** the tab of an artifact you work on live has the same **Live editing** icon, and the tab's own menu has
  the other way to work on it.
- **Copy link** copies the address on the site, which other people can open.
- **Someone else's artifact** of which you keep a copy has its owner's name on the card (**By Ada**). Its menu has **Sync
  now**, and **Open on** the site instead of **Work live**. While you may not edit it there, the cloud on the card says
  how many changes stay here.
- **To get such a copy**, paste the artifact's address on the site into **Import from link…**. If you may edit the
  artifact there, the copy syncs with it; else it is an artifact of your own, and the dialog says so. On the site's own
  library page, **Keep a copy on your computer** in the menu of an artifact you may edit copies that address
  ([more](connecting-agents.md#an-artifact-someone-shared-with-you)).

**Settings → Sharing** has when they sync: **Sync local copies by themselves**, and **Also check the sites** every so many
minutes.

## Start from a template

Click a template on the home page's line of templates or in **Templates**, or pick it in **New → Templates**. When it asks for something at
its start (as any type may), a form opens.

**On the left is the template:** its picture (its pages turn as you move the pointer across it), the types it makes, its
version (with **Update to <version>** when there is a newer one: [Updates](custom-types.md#updates)) and license, **Give it** (what to bring), **You get** (what it makes) and **About this template**, which opens its details in place of the form (what you filled in is not kept). Under them, **Or say it in any conversation** is one line to
paste into any agent's chat instead of using the form, such as `/open-artifacts podcast-digest@open-artifacts <link>`. It follows the
form as you fill it in, and leaves files behind: attach them in the chat.

**On the right is what it takes to start:** your material (paste a link or text, or add files such as a PDF: drop them, paste them or pick them), **What to make** when
the template offers several (defaulting to **Auto** so the agent decides unless you pick one), the **Language**, and
**Anything else** for what you want in your own words. Optional choices wait under **More options** (defaulting to
**Auto** unless you pin one down; so does **Make it as**, for a template that makes more than one kind of artifact), alongside the remembered **Include Open Artifacts template attribution and repo links**
toggle (synced with **Settings → Types** and `templateAttribution` in `settings.json`; unchecking it remembers the
preference across templates and conversations, and adds an omit line to copied prompts). **What the agent is given**, closed, is one prompt carrying only what you filled in
or selected—options left on **Auto** are omitted so the agent judges for itself. It changes as you type, and the agent
gets exactly that text.

**Copy prompt**, beside **Start**, copies that same text for you to paste into any agent. It makes and installs nothing,
and never waits for a required field: the prompt has the agent ask you for what is missing. Files stay behind, so attach
them in the chat.

**Hand to**, at the foot, is who does the work. Its menu lists who can take it on this computer, by how much is left for
you to do:

| In the menu | What you do |
| --- | --- |
| **Conversations already open** | Nothing more. The conversation takes the work when you press **Start**; a busy one, when it is done with what it is on. |
| **New conversation, starts by itself** | Nothing more. For an app that lists its models, pick the model and the reasoning effort beside it. |
| **New conversation, filled in for you** | Press Return there once. Open Artifacts opens the app with the message typed in: Claude Desktop, Claude Code in a terminal, or Codex, when this computer has it. |
| **Any other app** (**Copy prompt**) | Paste it into any agent's conversation. The button turns to **Copy**. |

Whichever you pick, the artifact is made first, with your files in its `sources/` folder and the prompt as its first
request, so what you filled in is kept. The next form opens on the choice you made last. An open conversation is never
picked for you: it may be in the middle of something else.

An app to press Return in needs the Open Artifacts plugin. One that doesn't seem to have it says **Needs the plugin
first** in the menu and links to how to add it. You can still pick it, but the form never does so for you.

When an app was opened with the message typed in, the artifact's page waits for it, and changes by itself once the agent
takes over. Until then it can open the app again, give the work to another agent, or copy the prompt.

**Beside a conversation** (the page in an agent app's side panel) there is no one to pick: **Start in this
conversation** hands the work to the agent you are talking to. If the app does not take the message, the panel shows
the words to copy.

Open Artifacts Desktop and DeepSeek Harness have two buttons in place of **Hand to**. **Copy prompt** copies the prompt
and makes nothing; it never waits for a required field, as the prompt has the agent ask you for what is missing.
**Start** makes the artifact: Desktop opens it, and you hand it to an agent from its page; DeepSeek Harness opens a new
session for it.

**Language** is the language of the whole artifact and the agent's reply. **Auto** is the one you usually use with your
agent; this browser remembers another choice for the next template. A template with a language field of its own (an
output language, what to translate into) shows that one instead, and what you pick there is remembered for that template.
See [Start one from the home page](custom-types.md#start-one-from-the-home-page).

In **Templates**, the foot of a template's card says which types it makes (**Slides**, **Docs**…), how often an official
one was installed, and its license when that is not MIT, the license of most. **License pending** means that the license
of the design it was made from is still being confirmed: get permission from the design's author before you use it.

At the corner of the card's picture, **Copy prompt** copies the prompt that has your agent use the template: paste it and
say what to make. The quick look and the template's details have the same button.

To see what a template makes before you start, move the pointer across its card's picture: it goes through the pages of
the template's example, the first at the left and the last at the right. **Quick look**, beside Copy prompt, shows them
large: **←** and **→** turn the page, **↑** and **↓** go to the template before or after on the
page, so you can go through a whole category (or what a search found) without closing it. **Use** starts the one you
are looking at, and **About this template** opens its details. Nothing is installed by looking.

**Used recently**, at the top of **Templates**, has the installed templates you used last. **Use again** opens the form
with the choices you made last time and the same agent picked. What you wrote and the files you added are not kept.

A template's details start with **Ask your agent**, a prompt with only the template and the language: add your request in
the box, press **Copy prompt** and paste it into your chat. See [Use it](templates.md#use-it). Under it are what the
template does, the ways to start and each thing its form will ask (what kind of answer, the choices and the default).
Beside them, under the pictures, are its category, version, license, author and source, and for a template adapted from
somebody's design a link to the original.

An official template that is not installed yet starts from the same form. A line under it says what is installed first,
and **Start** (or **Copy**) installs it and goes on. A template from another marketplace or a connected site first shows
what it would install, read from its files. The official templates show only while the official marketplace can be read;
see [Templates on the home page](custom-types.md#templates-on-the-home-page).

An artifact's card says, in **More actions**, which template it was made with. A page, a design or a design system made with someone else's
template runs restricted until you lift it there (**Lift restriction…**, which asks first). **Save as template…** keeps
an artifact of a built-in type as a template of your own ([Make one](custom-types.md#make-one)).

To make a template from nothing, press **Start** on **Make your own template**, the last card in **Templates**: say in a
sentence what each artifact made with it should be, and **Copy prompt** gives you the prompt for your agent, which makes the
whole template. **Export**, in your own template's details or beside it in **Settings → Types**, downloads it as a
`.zip` to share; **Install from a file or GitHub…** installs one someone shared, from its `.zip` or its GitHub
repository. See [Templates: make, share and install](templates.md).

## In a side panel

When the page is narrower than 600 pixels, as in an agent app's side panel, it lays itself out for the panel. It goes
by its own width, so it changes back as soon as it is wider again.

- **The bar:** **Open Artifacts**, search and settings. There are no tabs. Desktop has no search button there (its
  sidebar has the search), and a site's home page keeps its own buttons.
- **Make something new:** four built-in types as chips (the ones you make most, in their usual order; Docs, Slides,
  Sheets and Design to begin with), and **More…**, which opens the whole **New** menu: every type and your installed
  templates, and the rest of that menu where the page has it (a folder, Import from link).
- **Templates**, with **All templates ›**: the first four of the wide page's line of templates as rows (your installed
  templates first, then the official ones), each with its picture, its name, Official for the official marketplace's, one line
  and **Use**. A row starts its template as the wide page's does. With none to show, **Browse templates…** sits
  with the chips (on a page with Templates).
- **Recent**, with **All artifacts ›**: the five artifacts changed last, each with its type and when. A row opens the
  artifact as its card does.
- **All artifacts ›** opens the whole library, with its folders, filters, layout and New, under a bar with **‹** (back).
  Search in the bar opens it with the search box ready; back puts the search away. A folder's page has its path as on
  the wide page, whose first step goes back to the library. Templates and Settings open under the same kind of bar.
- **Templates' dialogs and the start form take the whole panel:** a template's details, **Use**'s install-and-start, a
  third party's **Install …?**, **Add marketplace** and a type's start form. At the top **‹** and the name (with
  Official for the official marketplace's); then the template's picture, the types it makes with its version and license,
  its line, **About this template**, the fields and the prompt; at the foot **Start in this conversation** beside a
  conversation, else **Hand to**, **Copy prompt** and **Start**. **‹** cancels.
  A template's details keep their buttons at the foot: **Use this template** across it, then **Install**, **Update**
  or **Uninstall**, with the reason one failed above them.

## Make a folder

- On the library page, open **New** and choose **New folder**. Type a name and click **Create**.
- Inside a folder, **New** has the same entry, and it makes the folder in the one you are in.
- **Search or create a folder** in an artifact's **Move to** panel makes one and moves the artifact into it in one step
  (**Create and move**).

Names are trimmed. They cannot be empty, cannot hold line breaks or other hidden characters (typing the name again
instead of pasting it fixes that), and take at most 200 characters. Two folders may have the same name.

## Open a folder, and find your way back

Click a folder's card to open its page: it lists what is directly in it. Above the heading a path shows
where you are (`Artifacts / Research / Drafts`); click a name in it to go there, or **Artifacts** to go back to the top.
The browser's Back button works too. The current folder's name in the path opens its menu.

A folder has an address, `#folder/<id>` after the page's own (for example `http://127.0.0.1:4900/#folder/fld_…`), so
you can bookmark it or reload the page and stay in it. A folder's menu has **Copy link** for that address.

The top level lists the folders at the top and the artifacts that are in none, together, in the order of the filter
menu; pinned folders come first.

In the browser, opening an artifact from a folder and clicking **×** takes you back to that list, even if you
moved the artifact in the meantime. **All artifacts** still goes to the top level. **Share…** on a card opens
the artifact with its Share panel already open. Refreshing the page won't reopen the panel.

Click the artifact's title to open its current library folder, if you have access, or choose **Move to…**.
On a site, only the artifact's owner can move it or choose **Move to trash**. A folder visitor without an
account can use **All contents** to return to the shared list. A link to one artifact alone gives no access
to its folder.

Deleting an artifact from the title menu asks first. Back in the list you have ten seconds to **Undo**, just
as when deleting from a card. On this computer the files stay on disk, and any web share stays live. On a site,
you can also restore it later from **Settings → Trash**.

### In the list view

Switch to **List view** and the list becomes a tree. The arrow before a folder shows what is in it under its row, folders
inside folders too, and the page stays where it is. The folders you leave open are open the next time. A click on the
folder's name still opens its page.

You can drag onto any row you see:

- onto a folder, however deep it is, to file something there;
- among what an open folder holds, which files it in that folder;
- among the rows of the list itself, which takes it out: to the top level on the home page, or into the folder whose page
  you are on.

On the keyboard, **→** opens a folder and then goes into it, **←** closes it or goes to the folder a row is in, and **↑**
and **↓** go from row to row. A search or a filter lists everything flat, without the arrows.

## Put artifacts in a folder, and take them out

- **Move to** in an artifact's card menu opens a list of your folders. Search for one by name, pick it, or pick **No
  folder** to take the artifact out of every folder. A place that cannot take it is greyed out and says why.
- Drag an artifact's card onto a folder's card. On a folder's page, drag it onto a folder in the path, or onto
  **Artifacts** to take it out to the top level. While you drag, the places that take it are highlighted. The [list
  view](#in-the-list-view) reaches folders inside folders too.
- An artifact you make **inside a folder** (with **New** on that folder's page) is filed in that folder. A duplicate of
  an artifact is filed where the original is.

A move shows at once; if it cannot be done (the artifact moved somewhere else in the meantime, the folder is gone or
full), the page puts it back and says why.

When you choose **Make a copy** in **Import from link…**, the library remembers the folder you started in.
If moving the copy there needs a sharing decision, review it first. If you cancel the move or the folder
can no longer take the copy, the notice tells you where to find it. You can retry the move without downloading
the artifact again.

## Select several artifacts

To file, pin or delete several artifacts at once, click **Select** beside the search, or choose **Select** in a card's
menu to start with that one (in a [side panel](#in-a-side-panel) the menu is where it is).

- **Choose them.** A click on a card or a row now chooses it instead of opening it. Hold **Shift** and click to choose
  everything between the last one and this one. **Select all** takes all that is listed; search or filter first to
  narrow that. In the list view, those in the folders you opened count as listed.
- **Then** use the bar over the list, which stays in sight while you scroll: **Move to…**, **Pin** or **Unpin**, and
  **Delete**.
- **Escape**, or **×** in the bar, stops choosing and changes nothing.

Good to know:

- What leaves the list (another search, a folder you close) is no longer chosen, so nothing you cannot see is deleted.
- **Delete** asks once, naming them, and one **Undo** brings all of them back.
- If some cannot be moved or deleted, the notice says how many and why, and those stay chosen.
- Folders cannot be chosen, and on a site only your own artifacts can. A folder shared with others takes several
  artifacts one at a time, because each move [asks who it lets in](#a-move-that-changes-who-can-open-something-asks-first).

## Move, rename, pin and delete a folder

All of these are in the folder's menu (**More** on its card, or its name in the path):

| Action | What it does |
| --- | --- |
| **Rename** | Gives the folder a new name. |
| **Pin** / **Unpin** | Keeps the folder first in the list. In Desktop the menu says **Pin to sidebar** / **Unpin from sidebar**: a pinned folder is a row in the sidebar. |
| **Move to…** | Opens a list of places: the top level (**No folder**) and the other folders. A folder cannot go inside itself or inside a folder in it, and a place that cannot take it (full, or too deep) is greyed out with the reason. |
| **Copy link** | Copies the folder's address. |
| **Delete** | Asks first, saying where what is inside goes. **Delete folder** removes the folder only: its artifacts and folders move up one level, to the folder it was in (or to the top level). No artifact is deleted, and this cannot be undone. |

A folder's card can be dragged too, onto another folder's card, onto a folder in the path, or onto **Artifacts**. A place
that cannot take it (the folder itself, a folder inside it, a place that is full or too deep) is not highlighted and
does not accept the drop.

## Search and filters

On short screens, **Sort and filter** opens its choices higher up when needed. Scroll inside a long project list to reach the remaining projects.

Searching or filtering shows **everything in reach as one flat list**, not folder by folder: the whole library from the
top level, or the folder you are in and everything inside it from a folder's page. Folders whose name matches come
first, in a **Folders** section, each saying which folder it is in; the artifacts follow, each saying its folder too (when it is not at the top level or in the folder you are in). The search box on a folder's
page is for that folder (**Search** and its name); when nothing in it matches, **Search all artifacts** widens the search
to the library. Clear the search to go back to the folder.

## Limits

| What | Limit |
| --- | --- |
| Levels of folders | 8 (the top level is the first) |
| Folders in the library | 1,000 |
| Folders directly in one folder, or at the top level | 1,000 (artifacts are not counted) |
| A folder's name | 200 characters |

Past a limit the page says so and creates or moves nothing.

## Where it works

- **The daemon's home page** in a browser, **Open Artifacts Desktop** and **DeepSeek Harness** show the same page, with
  the same folders: they read the one `folders.json`.
- Making something with **New** on a folder's page files it in that folder. On the home page and in Desktop the app makes the
  artifact itself; in DeepSeek Harness the agent makes it, and the prompt it gets names the folder.
- In Desktop, **Move to…** on an artifact's card or a sidebar row's menu moves the artifact's files on disk, so it is now
  **Move files to…**; the library's **Move to** is the one that files it in a folder.
- **A site's home page** is the same page on the site's own folders, with [sharing](#folders-on-a-site). It has no
  Templates tab: marketplaces are read and installed from on your own computer.
- When the folders cannot be loaded, the page lists every artifact without folders and says so.
- If `folders.json` is damaged and cannot be read, the library shows no folders. The next change sets it aside as
  `folders.json.broken-<time>` (so you can recover it by hand) and starts a new one. No artifact is lost: they show at the
  top level until you file them again.

## A description, a home page and a source

A folder of your computer's library can carry more than a name. Each of these is optional, and none moves a file.

- **A description**: plain text, up to 2,000 characters.
- **A home page**: one of the artifacts directly in the folder, the one a shared copy of the folder opens first.
  Moving that artifact out, or putting it in the trash, leaves the folder without one.
- **A source**: a project (a folder on disk where agent sessions work) or one agent session. The source's artifacts that
  are in no folder are **suggested** for the folder; you file one by moving it in, or pass over it so it is not
  suggested again. Made with a source and no artifacts named, the folder takes the source's artifacts that are in no
  folder yet.
- **Follow**: what the source's new artifacts do. `suggest` (the default) suggests them, `auto` files each new one in
  the folder by itself (the first folder that follows its source, when it is in no folder yet), `off` does neither.
  An agent needs [full access](settings.md#agent-permissions) to set `auto`.

```bash
open-artifacts folder create "Q3 review" --description "Numbers and the deck" --project .   # this project's artifacts
open-artifacts folder create "Spike" --session <id> --harness claude-code --follow auto
open-artifacts folder describe <id> "What it is for"     # empty text clears it
open-artifacts folder home <id> <artifact>               # or: none
open-artifacts folder follow <id> off|suggest|auto
open-artifacts folder suggestions <id>                    # folder dismiss <id> <artifact>… passes over them
```

On the library page:

- **Edit description…** in a folder's menu sets its description, which shows under the folder's name on its page.
- **Set as folder home page** in the menu of an artifact on a folder's page makes it the home page, marked **Home page**
  on its card; **Remove as home page** takes the mark off.
- The filter menu, with one project chosen, offers **File this project’s artifacts in a folder**: a folder named after
  the project, with the project as its source, that takes its artifacts in no folder yet and suggests its new ones.
  The page opens it.
- A folder with a source has **New artifacts from …** in its menu: **Do nothing**, **Suggest them** or **File them
  here**. What is suggested shows above the folder's contents (**One suggested artifact**, or how many): **Review**
  lists them, each with **Add** (a move into the folder) and **Pass over**; **Add all** and **Pass over all** do it for
  each.
- On a site's library page the description and the home page work the same for whoever may rename the folder (its
  owner); everyone who can open the folder sees them. A source, suggestions and sharing from a computer are this
  computer's library only.

## A default design system

New designs and decks start from a design system when one was chosen for them. There are up to three places to choose
one, and the first that has one wins:

1. **The folder.** A folder's menu has **Design system**: **None**, or one of the design systems filed in that folder or
   a folder above it. The folders inside it start from it too, unless they choose their own. The folder's owner and its
   editors choose it.
2. **You.** A design system's menu has **Make my default** (and then **Remove as my default**): any design system you
   can open.
3. **The site** (a site only). A design system's **Share** panel, for a site admin, has **The site's default design
   system** on its **Settings** page (the gear in the panel's title row). Only a design system everyone on the site
   can open can be the default (anyone may view it): for another one, duplicate it, share the copy with everyone on
   the site, and make the copy the default. Everyone else sees in the panel that it is the default.

An agent making a design or a deck asks the library for design systems and uses the one marked as the default without
asking you. A default stops applying when its design system goes to the trash, is moved out of the folder that chose it
(and the folders above), or (the site's) can no longer be opened by everyone; it applies again if that changes back.
Deleting a design system that is a default says so before it goes. This computer's library has the folder and your own
default; a site has all three.

## Share a folder from your computer

A folder of your computer's library can be shared to a site as **one link**, with everything inside it: its artifacts
and its subfolders, at any depth. It is shared the way a site takes folders:

- **To a share service, as snapshots.** Each artifact not on the service yet is uploaded as shared **through the
  folder**: it opens inside the folder's link (`<share page>/f/<id>`) and at its own link too. An artifact you had shared
  on its own already is used as it is. Then the folder's tree goes: its name, description, home page and subfolders.
  Everything in a shared folder can be seen: anyone with the folder's link can open each artifact in it. An artifact
  that went up before it had a thumbnail gets its preview picture once it has one (see [An artifact in a shared
  folder](sharing.md#an-artifact-in-a-shared-folder)).
- **To a live site.** The folder becomes one of your folders on the site (see [A folder from your
  computer](#a-folder-from-your-computer)): its artifacts not live there yet are published first, and who may open it is
  the site's sharing, set there or from here.

A site that does not take folders says so (`folders_unsupported`) and nothing is sent. You can ask an agent with
[Allow sharing or Full access](settings.md#agent-permissions) to share a folder, update it or stop sharing it.

```bash
open-artifacts folder share <id> --site <site>             # says what goes, then asks; --yes skips the question
open-artifacts folder share <id> --site <site> --sync live --access link --role viewer
open-artifacts folder share <id> --update                   # send what changed since
open-artifacts folder share <id> --auto on|off              # automatic updates
open-artifacts folder share <id> --exclude <artifact|folder>… [--site <site>]   # keep it here, leave it out there
open-artifacts folder share <id> --include <artifact|folder>…
open-artifacts folder share <id> --status [--fresh]
open-artifacts folder share <id> --stop --site <site>
```

- **What changed.** A shared folder is **behind** when its name, description, home page, tree or one of its artifacts
  changed since it was sent; `folder show` says so, and how many artifacts are **not sent yet**. `--update` sends it
  all. With **automatic updates** on, what you change goes by itself about 30 seconds after you stop.
- **What an agent does waits.** An artifact an agent files in a shared folder, or makes there, is not sent: it waits
  until you send the folder. A folder that follows its source with `auto` is the exception: what it files goes with the
  next automatic update.
- **A folder inside a shared folder** is shared with it. It can be shared on its own as well: then each artifact in it
  is in both links, and stopping one share leaves the other.
- **Leaving something out.** `--exclude` keeps an artifact or a subfolder in the folder here and out of the folder's
  share on that site, from the next send.
- **An artifact's own Share panel** names the shared folders it is in ("In the folder …", which opens the folder here),
  and its **Copy link** copies its own link. Stopping its share (**Stop everywhere**, or `open-artifacts share <id>
  --stop`) stops it everywhere on that site: the folders' shares there leave it out from then on. See [An artifact in a
  shared folder](sharing.md#an-artifact-in-a-shared-folder).
- **Taken down by the share service**, an artifact is left out of the folder's snapshot share there; restored with its
  files, it is in the folder again and goes with it. See [When the share service takes a share
  down](sharing.md#when-the-share-service-takes-a-share-down).
- **Stopping** a snapshot folder takes its link down; its artifacts shared only through it end with it, those you
  shared on their own stay. On a live site the folder becomes yours alone again and stays in your library there.

On the library page, **Share** on a folder's page (or **Sharing…** in its menu) opens the folder's sharing: one card per
site you share to that takes folders.

- **Share** on a card asks first, with what the command line says: **Live** or **Snapshots** when the site takes both,
  what is uploaded or published and what is used as it is, that its subfolders go with it, what is left out and why,
  who can open it (on a live site, **General access** and the role the link gives), **Allow copies** (snapshots) and **Update
  automatically** (both ways), and how many of your shares on the site it uses. A computer not signed in to the site
  for that way signs in from there.
- While it goes, the card shows the upload (**Uploading 1 of 3…**, then **Sending the folder…**). Shared, it has the
  folder's address with **Copy link** and **Open**, when it was sent, whether it is **Up to date** or what is not sent
  yet with **Send now**, the switches, what did not go and why, what is **Not shared with the folder** (each with
  **Share with the folder**), and **Stop sharing**, which asks first. A share the site ended says so, and the card
  offers to share it again.
- For a live folder, select a role when adding someone by email or change a member's role in the list.
  Existing domain and group grants appear there too. While anyone with the link may open the folder, **Copy link**
  copies the viewer invitation, which gives access to the whole folder; otherwise it copies the folder's address. For
  a higher role, use that role's **Copy invitation (Commenter)** or **Copy invitation (Editor)**. **Update automatically** can send new artifacts filed by a
  source set to `auto`. What an agent moves in still waits for you to send it.
  For live folders, `folder share <id> --status` gives the address separately from a confirmed viewer invitation.
  The role switches are independent. The initial `--role` selects the invitation to send. Both the text output
  and `--json` omit the other roles' invitation URLs.
- The folder's card and its page say **Shared**.
- **Do not share with the folder** in the menu of an artifact on the folder's page leaves it out from the next send
  (its card is marked **Not shared**); **Share with the folder** puts it back. With more than one site, each has its
  own entry.
- Artifacts in the folder not sent yet show above its contents (**One artifact here is not shared on … yet.**), with
  **Send now**.

## Moving into or out of a shared folder

Moving an artifact or a folder into a shared folder shares it; moving it out takes it off. So a move that joins or
leaves a shared folder asks first: it names the sites and says, for each, whether the thing joins or leaves the
folder there. On the command line:

```bash
open-artifacts folder move <artifact|folder> <folder>|top            # asks at the terminal
open-artifacts folder move <artifact|folder> <folder> --yes           # moved, and what joins is sent now
```

- What leaves a shared folder is taken off its site at once (an artifact shared only through it ends there; one you
  shared on its own stays shared).
- What joins one is sent with the move: everything in a shared folder is shared. (`--publish`, which used to ask for
  that, is still accepted.)
- A move that joins or leaves no shared folder just happens. A move asked from an agent's session is never asked and
  never sent: it only moves, and what joins waits for you.
- An artifact in the **trash** leaves every shared copy. Restoring it adds it back. If a folder is already sending when
  you move or restore an artifact, the change goes in a follow-up send.
- A folder that is shared, or holds a shared folder, cannot be deleted (`folder_shared`): stop its share first
  (`open-artifacts folder share <id> --stop --site <site>`).

On the library page the question is a dialog: **Move and share** moves and sends now, and **Cancel** moves nothing. **Delete** of a shared folder says it is shared and opens its
sharing instead.

## The command line

```bash
open-artifacts folder list                                # every folder, as a tree
open-artifacts folder show <id>                           # its artifacts, subfolders, shares and suggestions
open-artifacts folder create <name> [--in <folder>] [<artifact>…]
open-artifacts folder rename <id> <name>
open-artifacts folder move <artifact|folder> <folder>|top
open-artifacts folder delete <id> [--up]                  # --up: what it holds moves up a level
```

Each takes `--json`.

## Folders on a site

On a [site](hosting.md) you run or belong to, the home page is this same library page, so making,
opening, moving and searching work as above. Three things are different: every person has their own folders, a folder
can be **shared**, and what is in a shared folder follows it.

- **Your own folders.** Each signed-in person has their own tree of folders, kept by the site. The folders on your
  computer and those on the site are separate. The site starts new artifacts at the top level unless you choose a folder.
- **Default folder.** In **Settings → Default folder**, choose a folder you can add to and click **Save**. This applies
  to uploads from the top level, the first publication of an individual artifact from a linked computer with sharing
  permission, and creations through the site's MCP without a location. New artifacts inherit the folder's sharing,
  including later changes and access through parent folders. An explicit destination wins. Sending a whole folder,
  syncing and republishing leave this choice out. If the folder is unavailable or the site refuses the move, the
  new artifact stays at the top level. Save **Top level** to turn this off.
- **Where uploads go.** **New** on the site offers **New folder**. Choose **Upload** or drop a ZIP inside a
  folder to file it there. If the move would change who has access, review the change first. If you can't add to
  the selected folder or cancel the move, the upload stays at the top level. Use **Move to**
  or drag the card to file them later. Opening a folder from the library uses the list address (`?list`) so that
  a refresh keeps the list. Open an artifact from this list to keep the folder's tree beside it.
- **A folder's address** is `/f/<id>` on the site (`https://artifacts.example.com/f/fld_…`). **Copy address** in the
  folder's menu copies it. Without a home page (below), the folder's page in the library opens there, a reload stays in
  it, and the browser's Back button goes back to the list. Someone who is not signed in and has no guest standing is
  taken to sign in first and comes back to it. Someone who has no access to the folder, or when there is no such
  folder, gets one page saying "This folder is not shared with you" (it does not say which).
- **A home page and a description.** The folder's owner can give it a description (up to 2,000 characters) and choose
  one of the artifacts directly in it as its home page. With a home page, `/f/<id>` opens that artifact in the reading
  view; `/f/<id>?list` still opens the list. Moving the home page's artifact out of the folder, or trashing or deleting
  it, leaves the folder without one (restoring it from the trash does not bring it back).

### The reading view

`/f/<id>/<artifact id>` opens one artifact of the folder as `/a/<artifact id>` opens it (the same editor, role and
comments), with the folder beside it: the folder's name (a link to `/f/<id>`), **All contents** (`/f/<id>?list`), and the
folder's tree, with subfolders that open and close. Each artifact is a link, so moving between them works with scripts
off. In a narrow window the tree is a drawer, opened from a bar that also shows the position ("3 of 12") and
**Previous** / **Next**. The tree lists only what you can open. An artifact that is not in the folder, or that you
cannot open, takes you back to `/f/<id>`. A link to the folder pasted in a chat shows no preview of it: the page's
title is just "Folder".

### What a card's menu offers

What the menu offers follows the person's role on the artifact:

| Item | Who gets it |
| --- | --- |
| **Pin** / **Unpin**, **Copy address**, **Share…** | Everyone with a role on the artifact (pinning is each person's own). |
| **Rename** | Editors and the owner. |
| **Move to**, and dragging onto a folder | The owner. |
| **Select** ([several at once](#select-several-artifacts)) | The owner. |
| **Move to trash** | The owner. It asks first, then says it moved the artifact with an **Undo**; **Settings → Trash** restores it. |

A folder's menu follows the role the same way: **Rename**, **Move to…** and **Delete** are the owner's, **Pin** and
**Copy address** are everyone's, and **Share…** is there for the owner and for anyone a folder is shared with (who sees it
as words, below).

### Share a folder

Open the folder's menu and choose **Share…**, or click **Share** on the folder's page. The dialog is the artifact's
Share panel, for a folder:

1. **Add people.** Enter an email address or `@domain` for everyone at a domain. To share with a sign-in group,
   select **Choose one of your groups** and check the provider shown with its name. Choose a role (**Viewer**,
   **Commenter** or **Editor**) and click **Add**. Under **People with access** each person's role has a menu to change
   it, and **Remove access** takes them off (it asks first). The site decides which kinds of people a folder can be
   shared with by name, as for an artifact ([`OA_SHARE_PEOPLE`](hosting.md#roles-and-sharing)): on a site that shares
   by email address only, the field says so and refuses a whole domain before anything is sent; on one that names
   nobody, there is no field. Someone added before whose kind the site no longer allows is greyed, says they no longer
   have access, and offers only Remove.
2. **General access.** **Restricted** turns off direct invitations. People added here or with access through a parent folder can still open it. **Anyone with the link**: whoever opens
   its link gets that link's role (see [Guests on a folder's link](#guests-on-a-folders-link)). The role picker at the
   end of the row (**Can view ▾**; also **Can comment** and **Can edit**) chooses which role's link you copy. A link
   gives at most what the site's operator allows (`OA_LINK_MAX_ROLE`). There is no public access for a folder.
3. **Copy link.** Under general access, **Copy link** copies the picked role's invitation, which covers the whole
   folder tree; with **Restricted** it copies the folder's address, for people who already have access. The line
   beside it says who the link lets in. While the picked role's link is off, the button reads **Turn on link**. The
   **⋯** beside it has **Copy folder address**, **Turn off link** and **Reset link**. Reset asks first and gives a new
   address; the old one stops working and the people who joined with it lose access.

Only the folder's owner (and the site's admins) changes this; anyone else who can open the folder sees who has access,
and "Your role here: …". A signed-in person who opens a folder's link is taken to the folder's page (`/f/<id>`).

### Guests on a folder's link

On a site that lets guests in (the default; [`OA_GUESTS`](hosting.md#roles-and-sharing)), someone who is not signed in
and opens a folder's link is asked for a name, as at an artifact's link, and becomes a **guest** of that folder: they
get the link's role (at most what the site allows) on everything in it, at any depth, and are taken to `/f/<id>`. The
browser keeps one guest cookie per folder. A guest has no library of their own: without a home page they get a plain
list of the folder's contents beside its tree. They lose access when the link is turned off or reset, when the folder
goes back to **Restricted**, or when the owner removes them.

The folder's Share dialog lists, for its owner, the guests and the signed-in people who came in by a link, under
**People who joined**: each one's role (as words: it is the link's) and **Remove**, which asks first. Removed, they
lose what the link gave them; a guest's next visit is sent to sign in, and they can join again with a link that still
works. With `OA_GUESTS=false` a folder's link needs a signed-in person: an anonymous visitor signs in first and comes
back to the link, and the dialog's general access reads **Anyone signed in with the link**.

### A folder from your computer

Your computer can put one of its library's folders on a site you are linked to (the site says
`features.folders` when it can). The site keeps it as one of your folders there, with its subfolders, name, description
and home page, and files your artifacts in it. Sending it again brings that folder up to date instead of making a second
one, and changes only what came from your computer: what others put in it stays. A subfolder no longer sent goes as a
deleted folder does (what it holds moves up a level). An artifact you took out of the folder on your computer goes to
the top level of your library on the site, unless it was moved elsewhere there since. Its sharing is the site's: set it in its Share dialog or from the
computer. Stopping it makes the folder yours alone again; it stays in your library on the site.

Where an artifact you publish from your computer sits on the site is the site's: publishing it, the updates your
computer sends and your computer connecting again never move it, so a **Move to** on the site stays. Two things do:
sending again a folder you shared from your computer puts back in that folder each artifact it still holds on your
computer, wherever it was moved on the site; and unpublishing an artifact and publishing it again puts it at the top
level of your library there.

### What a shared folder gives

- **What is in it follows it.** A person with a role on a folder has the same role on every artifact and folder inside,
  at any depth, now and later. If an artifact is also shared with them by itself, they get the higher of the two. Nothing
  here removes an artifact's own sharing.
- **The folder's owner edits what others put in.** Someone with the **Editor** role can put their own artifacts in the
  folder and make folders in it. The artifact stays theirs; the folder's owner is an **Editor** of it. A folder an editor
  makes inside belongs to the folder's owner, who is the only one to rename, move or delete it.
- **Subfolders.** A shared folder's folders are shared with it. Their Share dialog lists, under **From folders above**,
  the people (and "Anyone with a link to …") who reach it through a folder above, read only and naming that folder;
  change them in that folder's Share. It lists only the folders above that you have access to.

### Folders shared with you

A folder someone shared with you is on your home page at the top level, marked **Shared with you** (in a search:
**By** and their name), among your own. In **Move to** such folders are a group of their own, **Shared with you**. Every
folder carries a mark, **Shared** or **Only you**. What you can do with it depends on your role:

| Your role | You can |
| --- | --- |
| **Viewer**, **Commenter** | Open it and what is in it (with that role on each). Pin it. See who has access in **Share**. |
| **Editor** | Also put your own artifacts in it (**Move to**), and make folders in it. |
| **Owner** (the person whose folder it is, and site admins) | Everything: rename, move, share and delete it. |

### A move that changes who can open something asks first

Putting an artifact or a folder in a shared folder shares it with the people the folder is shared with; taking it out
removes that. So when a move would change who can open something, the page asks before it moves anything: **Change who
can open "…"?** It says who gets access (the number of people, and anyone with the link) through the folder it goes to,
who loses it through the folder it leaves, and that people it is shared with directly keep theirs. **Move artifact** (or
**Move folder**) confirms; **Cancel** changes nothing. If what the folder is shared with changes while you decide, the
dialog says so and asks again. A move that changes nobody's access (between folders nobody else has, say, or within one
shared folder) just happens.

Only an artifact's owner moves it, so an editor cannot take someone else's artifact out of a folder. A folder moves only
within its owner's own folders.

### Delete a shared folder

**Delete folder** works as above: what is inside goes up a level, to the folder it was in (or to the top level), and no
artifact is deleted. The folder's sharing ends with it, so people lose what the folder gave them. An artifact someone
else put in goes back to the top level of its owner's list when the folder was at the top.

### Limits on a site

- A folder cannot be public. With `OA_GUESTS=false`, a folder's link needs a signed-in person.
- A guest of a folder sees the folder's artifacts but not the library page, search or the **Trash**.
- Adding someone to a folder does not send them an e-mail, and a plugin that sends invitations is not told (see
  [Plugins](plugins.md#guarded-actions)); tell them the folder's address.
- An agent connected to the site files only your own artifacts, and only into or out of folders that no one else can
  open. When the agent specifies a folder, a change in access is refused. Your saved default applies on creation
  when no location is specified. You can move an artifact yourself
  with **Move to** in the library, where you see who gains or loses access. An agent does not make, rename, delete or
  share site folders.

## Agents

Folders are yours to arrange: an agent does not file artifacts in folders unless you ask. `Artifact {action: "list"}`
gives each artifact's `library_folder` (its id and its path of names), and `{action: "list", scope: "folders"}` lists
your folders. The agent files an artifact with `Artifact {action: "move", url, library_folder}` (a folder id, `fld_…`,
or `top`; `from` makes it move only if the artifact is still where the agent thinks), and makes one in a folder you
named or whose page you made it from with `Artifact {action: "publish", type_url, title, library_folder}`. This is
not where the files go (that is `folder`), and a folder that does not exist is refused before anything is made or
moved. On a site the same calls work, with the limits above. Arranging (making, moving, renaming, describing folders) goes through
`open-artifacts folder …` or the daemon's Library API (`folders`, `folders.create`, `folders.update`, `folders.delete`,
`folders.move`, `folders.suggestions`, and `folderId` of `artifacts.create`). An agent needs sharing or full access to change a
folder share, including what it leaves out. `follow auto` requires full access. Moving an artifact into a shared
folder still leaves it waiting for the next explicit update. See [How agents use Open Artifacts](agent-guide.md)
and the [Harness API](spec/harness-api.md#library-folders).
