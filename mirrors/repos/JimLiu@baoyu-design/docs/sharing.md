# Sharing an artifact to the web

[中文](sharing.zh-CN.md)

Sharing gives one artifact a link that **anyone with the link** can open in a browser: they see it read-only, with no
Open Artifacts of their own and no account. The artifact stays on your computer; the share service keeps a copy of its
files and serves them at the link until you stop sharing.

An artifact can be shared to more than one kind of place. The official share service keeps a read-only copy of the
version you sent (a snapshot). A site you run yourself ([hosting](hosting.md)) keeps the artifact live: people sign in,
comment and edit together. Both are **sites** to Open Artifacts, and one list and one command, `open-artifacts share`,
cover them: see [Sites](#sites).

This page is about one artifact. A whole library folder of your computer can be shared too, as one link with everything
in it (`open-artifacts folder share`): see [Share a folder from your computer](library.md#share-a-folder-from-your-computer).
On a site you can also share a folder with people who sign in, with a role each, from the folder's Share dialog on the
site's home page: see [Folders on a site](library.md#folders-on-a-site).

You share from the **Share** button of the artifact's page (and of Desktop), or from the command line. Both use the
same daemon routes, so what you set in one shows in the other.

## From the Share panel

**Share** opens the panel in the middle of the window, over the artifact. Escape, a press outside it and ✕ close it from
any of its pages; the arrow beside a page's title goes back.

### Title and thumbnail

The gear beside the artifact's title opens **Settings**: the thumbnail, the title and whose artifact it is. **Edit**
changes the title in place. The button on the picture opens **Edit thumbnail** (also in the title menu): **Take
screenshot** uses the current view, **Upload image** takes a file, and an image can be pasted or dragged onto the
picture, then moved in the frame. **Use original** goes back to the picture taken here, which was taken once and does
not change with the artifact (see [The picture on a card](library.md#the-picture-on-a-card)). The gear is there for people
who can edit the artifact. On a site the page has the title and, for a page that names [its own
picture](types/page.md), that picture, which is changed in the page's files and not here; for the owner also what
viewers and editors may do.

### Sending an address or an invitation

- **Copy artifact address** in the title menu gives the current location, including the slide or heading when available.
  On your computer, the link button at the top of the Share panel copies the same address while the artifact is shared
  nowhere (**Copy private link**: it opens on this computer only), and the link of the first place it is shared in after
  that (**Copy link**). On a site, send the address (`/a/<id>`) to someone who already has access. A public artifact opens
  at that address for everyone. Copying an address leaves network sharing alone.
- To invite someone new, open **Share**. Under **General access** there is one **Copy link**, with a line beside it
  that says who the link lets in (for example "People with this link can view"). With **Anyone with the link**, the
  role picker at the end of the General access row (**Can view ▾**; also **Can comment** and **Can edit**) chooses the
  role, and **Copy link** copies that role's invitation (`/s/…`). **Can view** is picked first. A role the site does
  not offer is greyed in the picker, with why (a paid one opens **Upgrade**). With **Public**, **Can view** copies the
  address, which anyone can open. With **Restricted** there is no picker, and **Copy link** copies the address. A
  site may require sign-in; the line then says so. While the picked role's link is off, the button reads **Turn on
  link**. The **⋯** beside it has **Turn off link** and **Reset link** (it asks first), and on a site **Copy artifact
  address** for people who already have access. On your computer, a live site's card shows **Copy link** (its viewer
  invitation) on its row while the card is closed.
- This network's card has the same role picker and **Copy link**. While sharing on the network is off, the button reads
  **Share on LAN and copy**: copying is what starts sharing. Once it is on, the ⋯ also has **Show QR code** (a phone on
  the same network scans it and opens the same invitation, place included: the slide, page or screen in view) and, on
  a tailnet, **Copy Tailscale link**.
- A site's links have **Show QR code** in the same ⋯, both in the site's own Share panel and on its card on your
  computer, while the picked role's link is on: a phone on any network that reaches the site scans it. From the site's
  own panel it opens the place in view, as **Copy link** there does; from the card on your computer it opens the
  invitation, as that card's **Copy link** does. A site at `localhost` has none, as no phone can open that address.
  With **Can view** picked, while one screen of a design is shown on its own, the QR code opens that screen's
  [preview](types/design.md#edit-preview--export) and the ⋯ has **Copy preview link**, on every card. A site's preview
  can be kept on the phone's home screen, where it opens as an app of its own.
- Access from a folder is listed separately. Restricting this artifact or removing a direct grant leaves folder
  access in place. A folder invitation covers the whole folder, including subfolders. Other collaborators see
  the details and links they may use, without controls to change them.

The Share indicator and the library's **Shared** filter count active access, including inherited access.
A private live copy can keep syncing. A site that cannot confirm access is marked as unconfirmed.
Site settings count published copies so you can check them before removing the site.

### Choosing a site

On your own computer's daemon, the panel has one card per site, in the order of the [site list](#sites): this network,
the official site, then the sites you added. Every card starts closed, as one row: the site, where it stands (for
example **3 links on**, **Not shared**, **Shared · live**) and, on one not shared yet, **Share**. Click a row to open its
card; the panel keeps what you opened while it is open and forgets it when it closes. Each time it opens it reads every
site again (its name, what it offers your account). The panel and the **Add a site** preview use the built-in
Open Artifacts icon for the official site. Other sites can supply their own icons.

1. **Sign in.** A card whose site needs this computer signed in shows **Sign in**: a code, and the site's approval page in
   your browser. Approve this computer there and the card goes on by itself. On a site with both ways, live is a second
   approval, at the site's live address, and the card says so.
2. **Choose the way.** A site with both ways shows **The version I update** (you send a version, people see that
   version) and **Live** (people comment and edit together on the site; your computer keeps a copy that syncs with it). A way your plan does not
   have is greyed, with why and **Upgrade**; one the site has not opened yet says **Coming soon**. A card not shared
   yet has one line for what it cannot have (for example **Edit: paid feature · Upgrade**). Picking the other way
   changes the confirmation below to that way's.
3. **Share.** On a card not shared yet where this computer is signed in, opening the card (or **Share** on its row) goes
   straight to the confirmation, and so does finishing the sign-in: there is no second **Share** to press first.
   **Cancel** takes it away and leaves one sentence and **Share…** to bring it back. The confirmation says what goes (for a snapshot: how many files, how much, what is left out, whether
   viewers may copy it, and **Link expires** where the site can end a link by itself ([below](#when-a-link-expires)); for live: that this computer keeps a copy that syncs with the site, and when only people signed in can open its links),
   with the site's terms and privacy policy. When the site cannot take it (too large, a type it does not show yet, out of
   quota) it says why and offers no Share button.
4. **Shared.** The people, the general access with the role picker and one **Copy link** for the roles the site has
   for that way ([above](#sending-an-address-or-an-invitation)); the ⋯ beside it also has **Open**, which opens it on
   the site. Under it, one line of how it keeps up: for a snapshot when it was updated, with **Update now**, and when its link expires; for live,
   how the sync stands, and **On this computer**: whether you work on a [local copy](#a-local-copy-on-your-computer) or
   live on the site.
5. **The card's settings.** An open site card has a gear in its row. It opens the card's settings in the panel, with
   Back: for a snapshot **Update automatically**, **Allow copies** and **Link expires**, who is signed in there (for each
   way, when they differ) with **Manage all shares** and Sign out, and
   **Stop sharing** (it asks first, then goes back to the card). This network's card has no gear: its **Stop sharing**
   stays at its foot.

This network's card, for a type that cannot be shared on the network yet (one you made or installed that runs as a
page), stays one row that says so ("Can't be shared on the network yet: Field Notes stays on this computer"), with no
Share. A [page](types/page.md#on-your-local-network) uses a second port while it is shared. The people field takes only
the kinds of people the site shares with: on a site that shares by email address only, it says so under the field and
refuses a whole domain before anything is sent. Someone the artifact was shared with whose kind the site no longer
allows (a whole domain, a group) is greyed, says they no longer have access, and offers only Remove. The site's own
Share panel (a site you run, `OA_SHARE_PEOPLE`) does the same.

An address you add keeps its own place in the list. Once someone signs in to the site proving that address, the row
shows their name with the address under it, no longer pending, and a role you choose there (or **Remove access**)
changes what was given to that address, so they get exactly what the row says.

On the site, if you manage sharing and the site allows groups, open **Share** on the artifact or folder and
select **Choose one of your groups**. Pick the group and check its sign-in provider, choose a role and click **Add**.
The default role is **Viewer**. This list contains your own sign-in groups only.

On a shared card, picking the other way turns the share into it, after one confirmation that says what happens
([below](#turning-a-share-into-the-other-way)). A snapshot turned live keeps one card: the live artifact, with the
earlier link and **Copy** (it leads to the live one). What was done but not finished is said under the card; a step that
failed says which step it stopped at and which were done before it.

When the site keeps a live share read-only because your plan changed, the card says so, with **Turn back into a
snapshot** and **Upgrade**. Sharing live on a plan without it says that it needs another plan, with **Upgrade**. When
this computer was approved before the site let it change sharing, the card says **Sign in again to manage access from
here**, with a button that does it.

A failure is said in words, with what to do (sign in again, try again in a few minutes, remove big files). A share the
service took down, or that you stopped from another computer, says so on its card. The Share button and the home page
(the library page) mark an artifact that is shared.

## Sites

Sharing is one model: an artifact is shared **to a site**, in **a way its content is kept in step** with the folder on
your computer, with some **access**. A site is a place an artifact can be shared to. This computer keeps one list of
them, always in this order:

| Site | `site` name | What it is |
| --- | --- | --- |
| This network | `local` | This computer, for the people on its network. It has no address and no account, is always on, and cannot be removed or turned off. |
| The built-in site | `official` | The official share service, `https://open-artifacts.ai`. It can be turned off, never removed. |
| Sites you added | the name you gave | Any other site, by its address: a [site you run](hosting.md), or another share service. In the order you added them. |

```bash
open-artifacts site list          # one line per site; --json for the details, --fresh to read each site again
open-artifacts site status [<site>]   # what a site offers, who you are there, how many artifacts are published there
```

A `site list` line has, separated by tabs: the site's name, its own name, its address, its state, the ways it shares
(`live`, `snapshot`), who this computer is signed in as, how many of this computer's artifacts are published there, and
`default` for the default site. The state is `ready`, `signed out` (sign this computer in first), `offline` (it could not
be reached; what it offers is as last known), `unsupported` (it answers but offers nothing Open Artifacts can share to) or
`off` (you turned it off, [below](#turning-a-site-off)).

### Two ways content is kept in step

| | Snapshot | Live |
| --- | --- | --- |
| The original | The folder on your computer. | The site's copy. You work on a [local copy](#a-local-copy-on-your-computer) that syncs with it, or on the site itself. |
| What people see | The version you last sent, until you send another (**Update now**, `--update`, or [automatic updates](#share)). | The artifact as it is now. |
| What people can do | What the site gives a link: with the official site, read it, and make a copy when you allow it. | What the site's access and roles allow: comment, edit together, be named one by one. |
| Which sites | The official site and other share services. | A site you run (the Link: [Connecting your computers and agents](connecting-agents.md)), and the official site where your account has live artifacts. This network is live too: it serves the original from your computer. |

A site says which of the two it offers. When it offers both, a first share is live; `--sync snapshot` asks for the other.
An artifact has at most one snapshot and one live share on the web at a time (and one on this network): sharing it on a
second site of the same kind is refused, naming the site it is on. A snapshot on one site and a live share on another
are two shares, each with its own link.

### A site with both ways

A site can offer both, each at its own address: the official site takes snapshots at its own address and keeps live
artifacts where its discovery document's `live.api` says (another origin of the same site), or, when it offers live
artifacts to some accounts only, where your account's capabilities say once you are signed in (a version of Open
Artifacts too old to read that offers only snapshots on such a site). It is still **one site**:
one line in `site list`, one card in the Share panel. Signing in for live is a second approval, on the live address:
`site login official --sync live` after `site login official`. `site status official` says who you are for each way and
where live artifacts are.

What a site offers can depend on your account. When your plan there has no live artifacts but the site says another plan
does, live sharing is shown as a **paid feature** with an **Upgrade** link (the site's own page; Open Artifacts shows no
price and takes no payment). Asking for it anyway is refused with `upgrade_required`: the command prints one sentence and
the address to upgrade at, and nothing is sent. Once this computer is connected for live, what the site's Link says for
your account wins over the share service's word.

A live share's link opens for whoever the site lets in. Some sites let only people signed in to them join through a link:
the Share panel and `share --status` then say **anyone signed in with the link** instead of anyone with the link, and the
question before a live share says so.

### What a site offers

Before anyone signs in, the computer asks the site what it offers: the ways it shares, which levels of general access
(`restricted`, `link`, `public`), which roles a link can give (`viewer`, `commenter`, `editor`), whether people can be
named, whether a snapshot may be copied. The answer is the site's **discovery document**, `GET
<site>/.well-known/open-artifacts`; [Site discovery](spec/site-discovery.md) is the reference, for people who run a site
with their own sign-in and permissions. A site that has no document is asked at each protocol's own address instead
(`/api/v1/meta` for a share service, `/__open-artifacts/health` for a site you run), which is how the official site is
read today. After you sign in the site may say more or less for your account. What was read is kept for a day (in
`site-offers.json` in the Open Artifacts home), so a restart or an offline start still knows it, and `site status` or
`site list --fresh` read it again.

A choice the site does not offer is refused (`unsupported`), saying what the site does not offer or offers only for the
other way of sharing.

### Add a site, sign in

```bash
open-artifacts site add https://artifacts.example.com --name work
open-artifacts site add https://artifacts.example.com --no-browser   # print the address and code instead
open-artifacts site login official [--sync snapshot|live] [--no-browser]
open-artifacts site logout <site>
```

`site add` reads what the site offers, adds it and signs this computer in over the protocol it offers (live first when
it offers both): it shows a code, opens the site's approval page in your browser (`--no-browser` prints the address
instead) and waits until you approve. A name is letters, digits, `-` and `_` (at most 32); `local` and `official` are
taken; without `--name` it is made from the site's own name (a site called Open Artifacts gives `open-artifacts`), or
from the address when the site gives no usable name (`artifacts.example.com` gives `artifacts`). An address is `https`;
plain `http` only for this computer or a private network, and for another host with `--insecure-http` (`site status` then
says it is plain http). A site that only takes snapshots is kept as `sharing.sites.<name>.url`; one connected through the
Link keeps its address and sign-in in `remotes.json`. `site login` signs in to a site that is already in the list (`site
login official` is how you sign in to the share service, as `account login` does); `--sync` picks the protocol when
a site has both, and a site with both may ask once for each. `site logout` forgets the sign-in here.

**Opening a site in Desktop.** Approving the code connects this computer for sharing and sync. The site's tabs
in Desktop have their own sign-in. If signing in redirects to an external provider, Desktop opens the site's
Desktop confirmation page in your system browser so you can use your existing browser account (or sign in there),
then hands a single-use PKCE code back to Desktop so the tab signs in and opens the artifact. On older sites that
do not yet support the browser handoff, Desktop opens a dedicated sign-in window to complete the flow and then
reloads the tab. If the site offers a sign-in that stays on the site, you can use it directly in the tab.

### Sites in Desktop

In Open Artifacts Desktop, the button next to the service status in the library's heading names the [default
site](#the-default-site), or says **Only on this computer** when there is none. A dot beside the name means this
computer is signed out there, or the site could not be reached. There is no "current site": the library is always the
one on this computer, and switching only chooses where a share goes when no site is named.

Click the button to see every site that is on, in the order above: **Only on this computer** (this network) first,
then each site with its address, **Live collaboration** or **Snapshots**, the account this computer is signed in as,
and a check on the default.

- **Click a site** to make it the default. A site this computer is not signed in to asks for the sign-in first (the
  code and the approval page, as in Settings → Sharing), then becomes the default. **Only on this computer** clears the
  default. Choosing shares nothing, and [automatic sharing](#automatic-sharing) stays as it is in Settings → Sharing.
- **Open** shows the site: a site with live sharing opens in a Desktop tab, another opens its page in your browser.
- **Add a site…** (also **File → Add Site…**) opens the same dialog as Settings → Sharing: the address, what the site
  offers, a name, then the approval in your browser. **Make this the default site** is checked when there is no default
  site yet. **Manage sites…** opens Settings → Sharing.

**The official site's live address.** When the address you add is the official site's live address and this computer
has the official site already, the dialog offers **Sign in for live** to the official site instead of adding a second
site (or says you are signed in for live already). An address on the official site's host that the official site does
not name yet (such as `https://app.open-artifacts.ai` before the official site offers live sharing there) is added as a
site of its own, and the dialog says so: once the official site offers live sharing at that address itself, the two
become one site.

### Share to a site

```bash
open-artifacts share <id|url> --site <site> [--sync snapshot|live] [--access link|restricted|public]
                    [--role viewer|commenter|editor] [--no-copy] [--expires <n>h|<n>d|never] [--template on|off]
                    [--with-type] [--data] [--yes]
open-artifacts share <id|url> --update [--site <site>]     # a new revision now (snapshot), or sync now (live)
open-artifacts share <id|url> --status [--site <site>]     # every site this artifact is, or can be, shared on (or that one)
open-artifacts share <id|url> --refresh [--site <site>]    # read it again from the site
open-artifacts share <id|url> --site <site> --auto on|off | --copy | --no-copy | --expires <n>h|<n>d|never | --template on|off   # a snapshot's settings
open-artifacts share <id|url> --stop [--site <site>]
open-artifacts share list --site <site> [--json]           # what this computer shared on that site
```

`--site` names the site; without it the [default site](#the-default-site) is used. The first time the command says what
will be sent (for a snapshot, what goes and what is left out, [as below](#share); for a live share, that the site keeps a copy that follows
this computer's, and whether its type has to go with it) and asks `Share it? [y/N]`; `--yes` answers for you, and with no terminal
to ask at it shares nothing without `--yes`. Left out, `--sync` is the first way the site offers (live first), `--access`
is `link` on a snapshot and this network, and the site's own default on a live share, and `--role` is `viewer`.

| Option | Means |
| --- | --- |
| `--sync snapshot` / `--sync live` | How the content is kept in step ([above](#two-ways-content-is-kept-in-step)). |
| `--access`, `--role` | The general access and the role you want the invitation to grant, within the site's limits. |
| `--no-copy` / `--copy` | Snapshot: whether viewers may copy it. On a snapshot already shared there, only this changes. |
| `--expires <n>h` / `<n>d` / `never` | Snapshot: when its link ends by itself, counted from now ([When a link expires](#when-a-link-expires)). On a snapshot already shared there, only this changes. |
| `--auto on` / `--auto off` | Snapshot: [automatic updates](#share). On a snapshot already shared there, only this changes. |
| `--template on` / `--template off` | Snapshot of an artifact made with a template: whether the share names it ([below](#the-template-an-artifact-was-made-with)). On a snapshot already shared there, only this changes, from its next update. |
| `--with-type` | Live: send the artifact's type with it when the site does not have it (a type that is not built in). |
| `--data` | Live, a dashboard with live queries: its data goes too, to everyone who can open it. An agent needs full access and an explicit request to include the rows. |

`--site local` shares on this network, with no question. `--update`, `--stop`, `--status` and `--refresh` take none of
`--sync`, `--access`, `--role`, `--no-copy`, `--copy`, `--expires`, `--auto`, `--template`, `--with-type` and `--data`. `share <id> --status` lists the
artifact on each site that is on, in the fixed order, with the way, the link, the access and the state (`shared`,
`working` or `failed` with why), and the sites where it is not shared with what it could be (or why it cannot); with
`--site` it lists that site only. A `--stop` ends the share there: a snapshot's link stops working at once, and a live
share becomes local only again.

For a first live share with `--access link`, only the requested role is enabled (viewer by default).
Existing links keep their settings. To withdraw a link already sent, pick its role in **Share** and choose **Turn off
link** or **Reset link** in the ⋯ beside **Copy link**.
If the command cannot confirm the requested invitation, check the site's sharing settings before sending anything.

`share <id> --status --site <site>` reports the live address and role switches separately. It offers only a
confirmed viewer invitation. In `--json`, check the role's `on` and `url` in `target.links`. Other roles can be on
without their URLs being returned. `target.url` can be the ordinary address when there is no invitation.

### A local copy on your computer

An artifact shared live is on its site for everyone. On your own computer you choose how to work on it:

- **Work on a local copy** (new live shares start this way). The artifact opens on your computer as before, and you and
  your agent edit the copy there, also without a network. A sync joins it with the site from time to time: what you
  changed goes up in one step, and what others changed comes down. The link you give other people is still the site's.
- **Work live.** The artifact opens on the site, and a connection stays open: others see your changes at once, and you
  see theirs. Choose it while you edit together. When you turn it on from a local copy, it is a local copy again by
  itself about half an hour after you close it.

**Which ones.** Every type. Docs and Sheets need a site that takes their copies: on one that has to be updated first they
are only live, and the card says so. When the site is updated later, **Work on a local copy** can be chosen without starting
anything again, and nothing changes by itself: an artifact that is live from before stays live until you choose it in
its menu on the [library page](library.md#local-copies).

**A page of the site you left open.** After 12 hours an open page can no longer connect to the site again once its
connection breaks, for example when the computer slept. The page then says that it was open for too long and no longer
gets updates. Press **Reload** in that line to see the latest and go on. Nothing is loaded again by itself.

**Where you see it.** Click the title. The menu says **Local copy** on the page of your computer and **Live editing** on
the page of the site, and how it stands. While you work live, an icon beside the title says so without opening the menu;
a local copy, the usual way, shows nothing there. The site's page says it to you only, as the owner, and only when a
computer of yours is connected to the site or the page was opened from one. An artifact that is not shared live has none
of this in its menu.

**To switch**, choose the other way in the title's menu.

- **To live** (**Work live**): what you changed is synced first, then the same tab goes to the site's page. A conflict
  has to be settled before.
- **Back to the local copy:** on the site's page, choose **Work on a local copy**. The page waits until everything is
  saved, then the same tab goes to your computer, which brings the newest version there and opens it at the same place.
  Open Artifacts has to run on that computer. When you get there another way than from the site's page, one button asks
  first. When the switch fails, the page says why, with **Try again** and the way back to the site.
- **When the menu has Open on this computer instead:** you opened the site's page by its link, in a browser that has not
  come to the site from your computer yet, so the page does not know where your Open Artifacts is. Choose it. A new tab
  opens the artifact there, at the same place, and asks **Use a local copy?** before it switches. It needs Open
  Artifacts 0.39 or later running on this computer, on its usual port (4800). If nothing opens, or the site opens again,
  choose **Work on a local copy** in the artifact's menu on the [library page](library.md#local-copies) there. On a
  phone the menu only says to open the artifact on your computer.

While the site cannot be reached, an artifact you work on live opens on your computer, still as **Live editing**, with
the icon in the color of a warning. It can be made a local copy once the site is back. In a doc or a sheet the menu says
that what you write meanwhile is not sent.

After **Local copy** the menu says how the sync stands:

| It says | It means |
| --- | --- |
| **synced 10 minutes ago** | Both sides are the same, as far as this computer knows. |
| **3 changes not synced** | Three files here are not on the site yet. |
| **newer version on** the site | Someone changed it there; a sync brings it here. |
| **3 conflicts to settle** | Both sides changed the same thing ([below](#when-both-sides-changed-the-same-thing)). |
| **can't reach** the site | Your changes are kept here, and it tries again by itself. |
| **sign in to sync** | This computer is signed out of the site. The menu's next row signs it in again. |
| **last sync failed** | The menu says why, and what to do. |

**Sync now** under it syncs, and the menu stays open to show how it goes. It becomes **Settle conflicts** or **Sign in**
when that is the next step. **Open on** the site is there too. The two ways to work on it are also on the site's card in
the Share panel, as **On this computer**.

When a local copy cannot go on without you (a conflict, a sign-in, or a sync that failed), a message on the page says so
once, with the step to take. It stays until you close it or it is settled.

**When it syncs.** By itself: when you open the artifact or come back to its page, when your agent has finished its
turn, when you close the page, and two minutes after the last change. While nothing changes and nobody opens it, it asks
the site for nothing. In **Settings → Sharing** you can turn that off (**Sync local copies by themselves**; then it
syncs only when you ask) and have the sites checked every few minutes too (**Also check the sites**).

**Comments** people write on the site come with the next sync, and so do their requests to your agent. Until then the
site says when your computer last synced, and that what they send is delivered at the next sync.

From the command line, `open-artifacts sync` syncs every local copy, `open-artifacts sync <id>` one, and `--live` or
`--local` changes how you work on it.

#### When both sides changed the same thing

A sync joins changes to different slides, boards, files or settings by itself, and in a doc or a sheet the words and cells
of both sides, also when two people wrote in the same paragraph. Changes to different parts of one slide or board are joined
when it is certain what belongs where. When both sides changed the same thing, for example the
same cell, or one side deleted a paragraph the other wrote in, it is a conflict: nothing of the artifact is sent until you say what to keep. You can go on working meanwhile, and your
other artifacts still sync.

**Settle conflicts** (in the title's menu and in the Share panel; **Settle** in the message) lists each one by its name,
with what happened on each side and the settings both changed. **Compare** shows the text here, on the site, and as it
was at the last sync, with the changed lines marked. For each one, choose:

- **Keep mine**: the site gets your version. When you deleted it here, it is deleted there too.
- **Use the site's**: your version here is replaced. When it was deleted there, it is deleted here too.
- **Keep both**: the two stay side by side, for example as two slides. It is offered where that is possible.

Nothing is chosen for you. The buttons at the top answer all that are left at once. Many cells of a sheet are listed as
the ranges they fill, and of more than 50 conflicts only the first are listed. **Sync with these answers** then sends
everything in one sync.

**Ask** your agent **to join them** instead when you want parts of both: the agent reads the versions, joins them in the
file, and syncs.

#### An artifact someone shared with you

An artifact somebody else shared with you on a site as an **Editor** can have a local copy on your computer too. Give its
address to **Import from link…** in the library, to `open-artifacts pull <link>` or to your agent. It opens, syncs and
settles conflicts like a copy of your own. As a commenter or a viewer you get a copy of your own that does not sync.

The status and the card in the Share panel say whose artifact it is. How it is shared, its name on the site and taking it
off are up to its owner, so the panel has a link to its page there instead of settings. **Work live** is not in the menu
either: open the page on the site for that. Two more states can show:

| It says | It means |
| --- | --- |
| **changes come in, none go out** | You may only view or comment on it now. Changes on the site still come here. |
| **3 changes stay here** | The same, and three files you changed wait on your computer until you can edit it again. |

When it is not shared with you any more, or was deleted, the copy stays on your computer as an artifact of your own, and
a line above the page says so. More in [Connecting your computers and agents](connecting-agents.md#an-artifact-someone-shared-with-you).

### Turning a share into the other way

On a site that offers both, a share can change its way and keep its link. This computer does the work, after your word:
run the share command with the other `--sync`. It says what will happen and asks `Turn it? [y/N]` (`--yes` answers).

```bash
open-artifacts share <id> --site official --sync live       # a snapshot becomes a live artifact
open-artifacts share <id> --site official --sync snapshot   # and back
```

- **Snapshot to live.** The artifact is published to the site, and the folder stays on your computer, as a [local
  copy](#a-local-copy-on-your-computer) that syncs with it. Then the share service is told that the snapshot's link now
  leads to the live artifact (`live_url`): people who open the old link reach the live one. The snapshot's automatic
  updates stop. The site shows one share, the live one, noting that the snapshot link redirects to it. A share service
  from before this cannot redirect: the live share stands, the snapshot link keeps showing the snapshot, and the command
  says so (stop the snapshot when you no longer want it).
- **Live to snapshot.** In this order: the latest is brought from the site, it is sent as a new revision of the snapshot
  (or shared as a new snapshot when there was none), the snapshot link stops redirecting, and the live artifact is taken
  off the site, with its comments there and the people it was shared with. The first step that fails stops it: the
  command says what was done, the live artifact stays, and the snapshot link never points at an artifact that is gone.
  Run the same command again once the problem is fixed.
- Stopping a share that was turned live stops both: the snapshot link first, then the live artifact.
- When the site no longer lets your account share live (your plan changed), nothing changes by itself. The site keeps the
  artifact read-only; `share --status` and the Share panel say so and offer turning it back into a snapshot (the command
  above) or upgrading.

### Who may open a live share, from this computer

Who may open a live artifact is the site's: its general access, its links, the people it is shared with. Where the site
lets this computer change it (it offers it, and you allowed it when you approved this computer), the Share panel shows
and changes it here, and `share <id> --site <site> --access … --role …` sets it with the first share. A computer you
connected before the site offered this has to be connected again: the panel says **Reconnect**, and the command line is

```bash
open-artifacts site login <site>
```

which asks you to approve this computer again (a `scope_missing` answer means the same). Until you do, what you
published stays linked and keeps syncing; change who may open it on the site.

This is the same for a local copy: people, access and links are kept by the site, so changing them needs the site.

**What people can keep.** An editor can have a whole copy of the artifact on their computer, with its comments and data,
and go on working on it there without a network. A viewer or commenter can download it, viewers only while **Viewers can
download and export** is on. The site cannot take back what was downloaded. When you lower somebody's role, stop sharing
with them or delete the artifact, their computer gets and sends nothing new, and what it has stays there. For something that must
not stay on other computers, turn that setting off and share it with viewers only.

### The older commands still work

The commands from before sites still work and do what they did. Each has a newer spelling:

| Older | Newer |
| --- | --- |
| `open-artifacts account login` / `logout` / `status` | `site login official` / `site logout official` / `site status official` |
| `open-artifacts share <id>` (no `--site`) | `share <id> --site <site> --sync snapshot`. The older form always makes a snapshot, at the default site when that takes snapshots, else the official site. |
| `open-artifacts share <id> --update` / `--stop` / `--status` / `--refresh` | The same with `--site <site>` |
| `open-artifacts share <id> --auto on\|off`, `--copy` / `--no-copy`, `--expires …`, `--template on\|off` | The same with `--site <site>` |
| `share list [--all]` | No newer spelling yet: use the older form. |
| `open-artifacts remote add <name> <url>` | `site add <url> --name <name>` |
| `open-artifacts remote list` / `status` / `remove <name>` | `site list` / `site status` / `site remove <site>` |
| `open-artifacts remote default <name>` | `site default <site>` |
| `open-artifacts remote auto on` / `off` | `config set sharing.autoShare auto` / `manual` |
| `open-artifacts publish <id>` | `share <id> --site <site> --sync live` |
| `open-artifacts unpublish <id>` | `share <id> --stop --site <site>` |

The older commands and the newer ones are one thing: a site added with `remote add` is in `site list`, and a share made
with `publish` is in `share <id> --status`. [Settings](#settings) has the same for the older keys.

### The default site

The **default site** is the one used when none is named: `open-artifacts share <id>`, and [automatic
sharing](#automatic-sharing). `site default <site>` chooses it, `site default --clear` says you want **none** (`local`
cannot be it): every share then names its site. While you have not chosen, the default is the site an install preset
names (`OPEN_ARTIFACTS_DEFAULT_SITE`), else the official site while it is on, else the only added site that is on. If
there is none, `share` says `No site to share to: name one` (`--site <site>`). In Desktop, the [site
switcher](#sites-in-desktop) chooses it too.

### Turning a site off

```bash
open-artifacts site disable <site> [--stop-shares]
open-artifacts site enable <site>
```

A site that is turned off (`sharing.sites.<name>.enabled: false`) is for the time being not used: nothing new is shared
there and every command that would share there is refused (`site_disabled`). What was shared there before **stays shared**
and is never hidden: it is still in `share <id> --status` and `share list --site <site>`, and `share <id> --stop --site
<site>` still stops it. `--stop-shares` stops every share of this computer there first, then turns the site off; a
share that could not be stopped is named, and the site is turned off all the same. Turning off the default site forgets
your choice, so the default is chosen as when you have not chosen one. A site an install preset set up without the official site (`OPEN_ARTIFACTS_OFFICIAL_SITE=0`) cannot be
turned on here.

### Removing a site

`open-artifacts site remove <site>` takes a site you added off the list, signs this computer out of it and forgets what it
offers. The built-in sites are refused (turn `official` off instead). A site where this computer has snapshots is refused,
naming the artifacts: stop them first. A site connected through the Link that still has published artifacts is refused too,
unless `--force`, which leaves them local only (as `remote remove --force` does). Removing the default site while
[automatic sharing](#automatic-sharing) is on turns automatic sharing off, and the command says so: the site that is the
default now does not start receiving every new artifact without you deciding it. Settings → Sharing on the home page
says the same before you remove it, and after.

On the home page, Settings → Sharing lists the sites with what each offers and who this computer is signed in as: on a
site with both ways, one line per way when they are different accounts. Signed in for one way only, the row offers
**Sign in for live** (or for the version you update), which is its own approval, at the site's live address for live.

### Automatic sharing

With `sharing.autoShare` set to `auto`, every artifact created from then on is shared to the default site by itself, in
the background, when that site shares live; artifacts made before are left as they are. `manual` (the default) shares only
what you share. It is the older "publish new artifacts by themselves" (`remote auto on`):

```bash
open-artifacts config set sharing.autoShare auto
```

Until it is there, the default site's card on the artifact's Share panel says it is being shared automatically, or that
the last try failed and why; it is tried again by itself.

## Before the first share: sign in

```bash
open-artifacts account login            # opens the share service in your browser; approve this computer there
open-artifacts account login --no-browser   # prints the address and the code instead
open-artifacts account status           # who this computer is signed in as (--json for the details)
open-artifacts account logout           # forget the sign-in here and revoke it at the service
```

Signing in is per computer. The token the service gives is kept in `~/.agents/open-artifacts/share-accounts.json`
(mode `0600`); it is never printed, logged or answered by any route. When the service says it is no longer valid
(you revoked the computer in your account), it is forgotten and `account login` asks again.

`account login`, `logout` and `status` are the older spellings of `site login official`, `site logout official` and
`site status official`; for any other site it is `site login <site>` ([Sites](#add-a-site-sign-in)).

## Share

```bash
open-artifacts share <id|url>
```

The first time, the command says what will be sent and what is left out, then asks `Share it? [y/N]`:

- **Sent:** the artifact's files as an export carries them. Its uploads (the files in `_blobs/`: images, videos, data
  files) go at the web address the page asks for them by, `_blob/<id>`, with their media type; every other file goes at
  its own path. When there is something to say about where it came from (it [goes as a page](#a-type-the-share-service-does-not-show),
  or it [names its template](#the-template-an-artifact-was-made-with)), `_artifact.json` goes too.
  A doc's charts, SVG files and cropped pictures also go as PNG pictures (`_pictures/`), made by Chrome on this computer,
  so that a reader can [copy the doc into another editor](types/docs.md#edit-review-suggestions--export); without Chrome the doc is
  shared as it is. A copy someone makes of the share leaves them out.
- **Left out:** the version history, the comments, the agent's channel (`_agent/`), every dot file (`.artifact.json`,
  `.gitignore`, …), and names the web cannot serve (a reserved folder such as `_share/`, two files that would have one
  address). The command counts and names them.
- The size, against the service's limits; a type the service does not take is refused before anything is sent, unless
  it is a type with a page of its own and the service shows pages: then it goes as one
  ([below](#a-type-the-share-service-does-not-show)). A
  release newer than every viewer the service has is shown with its newest viewer, so a new release shares at once.

`--yes` answers for you (the only way to share where there is no terminal to ask at). The upload shows its progress,
and the command ends with the link.

| Option | Means |
| --- | --- |
| `--no-copy` / `--copy` | Whether viewers may copy it into their own Open Artifacts ([Make a copy](#making-a-copy-of-a-shared-artifact) on its page). |
| `--expires <n>h` / `<n>d` / `never` | When the link ends by itself, counted from now ([below](#when-a-link-expires)). `never` by default; on a share already made, only this changes. |
| `--auto on` / `--auto off` | Update the share by itself 30 seconds after you stop changing the artifact or its title, at most once a minute. Off by default. |
| `--template on` / `--template off` | For an artifact made with a template: whether the share names it ([below](#the-template-an-artifact-was-made-with)). On by default; on a share already made, from its next update. |
| `--update` | Send a new revision now. Only files that changed are uploaded; the service keeps the rest. |
| `--status` | Show the link, when it was last updated, and its settings. For a share the service took down, it asks the service again and says why, and whether it was restored: one restored live is shared again at its link. |
| `--refresh` | Read the share again from the service. |
| `--stop` | Stop sharing: the link stops working at once, and the copy at the service is deleted. |
| `list [--all] [--json]` | Your shares at the service, newest first (`--all` also those you stopped). |

Every update sends the artifact's current title. Renaming the artifact counts as a change: the Share
panel offers Update now, and with automatic updates on the new title goes up by itself, without a new revision when no
file changed. If a file changes while it is being sent, the update starts again once; a second change ends it with
`conflict`, and you run it again.

With `--auto on`, the daemon watches the folder and the artifact's title and sends one update at a time. It skips an
update when nothing that is shared changed, starts at most one update a minute for each artifact however often it
changes, waits longer after each failure (up to 30 minutes), and stops trying on a failure that waiting will not fix
(signed out, the share stopped at the service, too large, out of quota): `share <id> --status` says why. When the
service says there were too many updates (`rate_limited`), the next try waits at least as long as its `retry-after`;
this shows in `--status` and the Share panel, with when the next try is, only when it happens several times in a row
(a manual Update now shows it at once). When the daemon starts again, a share whose files or title changed while it
was off is updated.

### When a link expires

A snapshot's link works until you stop sharing it. You can also give it a time, on a site that ends links by itself (the
card offers it only there; the command says when a site cannot):

```bash
open-artifacts share <id> --expires 7d      # at the first share, or on one already shared: 7 days from now
open-artifacts share <id> --expires 36h     # any whole number of hours or days, from 1 hour to 3650 days
open-artifacts share <id> --expires never   # take the time away again
```

In the Share panel, **Link expires** is in the confirmation before the first share and on the card's settings page (the
gear in its row), as one folded line that says what holds now. Click it for **Never**, **1 hour**, **1 day**, **7 days**,
**30 days**, or **Custom**, any whole number of hours or days. The card, `share <id> --status` and `share list` say when the link ends.

- **It is counted from when you choose it.** Choosing a time again starts from then, so it makes the link last longer or
  shorter. Sending a new revision, also with automatic updates, never moves it.
- **When the time is over, the share ends as with Stop sharing.** The link stops working at once and says that it has
  expired; the copy at the service is deleted; it leaves the folders shared there. The artifact on your computer stays as
  it is, and so do the copies people made. It cannot be brought back: sharing again gives a new link, with no time unless
  you set one.
- **The service keeps the time**, so it holds while your computer is off. A site may allow less than 3650 days; the panel
  and the command say how much.
- **Snapshots only.** A live share's links and a shared folder have no time of their own: turn the link off, or stop
  sharing. A snapshot shared through a folder can have one; it then leaves the folder's page when it ends.

### A type the share service does not show

The official share service shows the built-in types and pages. An artifact of a type of yours, or one you installed,
whose page frame-host runs (its `index.html` declares `// artifact.json`: see [Types you make](custom-types.md)) goes
there as a **page**: a snapshot of the artifact together with its type's page.

- The type's `index.html` and its `artifact-type/` folder go with the artifact's own files, and win over the artifact's
  own files at those paths. Its data (`db/`) and uploads go as always.
- The size limits count the type's files too. When one of them is over a limit (a large font, say), the refusal says it
  is the type's.
- It is the type as it is now. A newer version of the type installed here makes the share behind; its next update sends
  the type's page as it is then. A share keeps going as a page; if the type is gone from this computer, it cannot be
  updated (`type_missing`) until the type is back, and Stop sharing still works.
- On the web the page gets what a shared page gets: its data read-only, its own files, and who is viewing. What else its
  type asks for (a model, connectors, the sites listed in `openArtifacts.network`) does not work there.
- `_artifact.json` says where it came from: `type` `page`, the capabilities the type's page declares, and `flattenedFrom`
  with the type's id, uid, where it was installed from (`source`, `local` for a folder of yours) and version, and the
  sites it may reach (`network`). A copy reads it ([below](#making-a-copy-of-a-shared-artifact)).

The confirmation (the command's question and the Share panel) says so before the first share. A site you run yourself
is different: a live share there sends the type itself ([`--with-type`](#share-to-a-site)), and the artifact follows it.

### The template an artifact was made with

An artifact made with a template names it in the share by default: `_artifact.json` carries `template` (its `slug`,
`uid`, `version` and `source`), for the share's page to show and for a copy to keep. To leave it out, untick **Name the
template it was made with** in the confirmation, or run `share <id> --yes --template off`. On a share already made, the
**Name its template** switch on the card's settings page (the gear in its row) or `share <id> --template on|off` changes
it from its next update. An artifact made with no template has no switch.

### When the share service takes a share down

The share service can take a link down (for example after a report). The Share panel and `share <id> --status` say
so, with the reason the service gives, and this computer remembers it across restarts until the artifact is shared
again. The service keeps the shared files for a while (90 days on the official service), so it can restore the share:

- **Restored with its files:** the same link works again at once, on the same revision. The next time this computer
  asks the service (`share <id> --status`, `share <id> --refresh --site <site>`, or sharing the artifact again), it
  takes the share back: the artifact is shared at its old link again, automatic updates come back on if they were on,
  and updates go to that share. Sharing it again sends a new revision of that share, at the same link. If the live
  revision is not the one this computer last sent (another computer updated it), the artifact shows as changed since.
- **Restored after its files were gone:** the link stays off until you share the artifact again
  (`open-artifacts share <id>`, or Share in the panel). That sends its files to the same share, and the same link works
  again. `share <id> --status` says when this is the case, also when this computer never saw the share taken down (it
  was taken down and restored while nothing here asked): it then shows the artifact as no longer shared, taken down,
  and restored.

If the service has not restored it, sharing it again makes a new link. A share stopped elsewhere (at the service's site
or from another computer) or whose [time ran out](#when-a-link-expires) always gets a new link.

An artifact in a snapshot folder shared to that service is left out of the folder's share there once it is found taken
down (the folder's card lists it as **Not shared with the folder**). Taken back after a restore with its files, it is
in those folders again, and they are sent with it at once, at the same share. A send of such a folder first asks the
service about what it left out this way, so a share restored meanwhile goes with the folder: one shared through the
folder would end at the service if the folder were sent without it.

### An artifact in a shared folder

An artifact that is in a library folder shared to a site is shared there with the folder: everything in a shared
folder can be seen. Its Share panel and `share <id> --status --site <site>` name the folders. Uploaded with its folder,
it is shared **through the folder**, and it has its own link all the same, which the panel's **Copy link**, the
library (deleting it warns that this link keeps working), an agent's `delete` answer and `share list` give. Taken out
of its last shared folder there, it stops being shared; one you shared on its own before stays shared.

On that site's card in the Share panel:

- A line under its Copy link says **In the folder "…"** (and **and N more** when more than one shared folder there
  takes it). On the home page in a browser it opens that folder in the library; in an app with its own way between artifacts
  it is words only.
- **Stop sharing**, on the card's settings page (its gear), asks first. It has one choice, **Stop everywhere**, and
  says that it leaves its folders there too: its link stops, and those folders' shares leave it out from then on.

Putting it in a folder, or taking it out, is the library's **Move to**: the Share panel has no folder picker.

```bash
open-artifacts share <id> --stop [--site <site>]               # stop it everywhere: the folders leave it out from then on
```

Updating it, its automatic updates and copying work as for any share.

The share service shows its preview picture (on its folder's page, for one): this computer's thumbnail of it, or
a newer picture when the artifact changed since that was taken. One shared before there was a picture of what it holds
gets its preview once there is one: when one is taken here (by the library page of Open Artifacts Desktop or the DeepSeek
Harness app) or chosen in [**Edit thumbnail**](#title-and-thumbnail), when its folder is sent, or when its share is read again from the service. The picture goes to the revision people see, with no new revision,
and only while that revision is what the artifact is here; a share service that takes a preview only with a new
revision gets it with the next update.

## Making a copy of a shared artifact

While a share allows copies, its page offers **Make a copy**. It gives the person a short prompt to paste into an agent
app that has Open Artifacts; the prompt carries the share's copy link, `https://openartifacts.net/a/<id>/copy`. The
agent makes the copy from it (`Artifact {action: "import", source: "<copy link>"}`) and it opens for the person. Make a
copy also offers the files as a `.zip` to download, for someone without Open Artifacts.

Without an agent, make the copy on the home page (`open-artifacts open`, the library page Open Artifacts Desktop shows
as its home tab too). **Import from link…** (in the **+** menu at the top of the library; in Desktop in the **+** menu
of the tab bar, and **File > Import from Link…**) asks for the link, either the copy link or the share page's own address, and **Make a copy** makes the
copy in your Open Artifacts folder and opens it. It takes the address of an artifact on a site you are signed in to
([a copy of someone else's](#an-artifact-someone-shared-with-you)), and the link of a design canvas, a slide deck, a design system or a page shared on claude.ai too
([design](types/design.md#bring-a-design-over-from-claudeai), [slides](types/slides.md#bring-a-deck-over-from-claudeai), [design system](types/design-system.md#bring-a-design-system-over-from-claudeai), [page](types/page.md#bring-a-page-over-from-claudeai)). A link pasted on the page
outside any field, or dragged onto it, opens the same dialog with the link in it; nothing is copied until you choose
Make a copy. A copy that cannot be made says why in the dialog, or in a notice when the dialog was closed meanwhile.
When a copy leaves something out (an upload claude.ai no longer has), the dialog says what before the copy opens, and
**Open** opens it.

If you start the copy in a [library folder](library.md), it goes into that folder even if you visit another one
before the download finishes. The library asks before sharing the copy. Canceling that move leaves the new
artifact at the top level. Closing the dialog during download lets you keep browsing and open the copy later.

From the command line:

```bash
open-artifacts import https://openartifacts.net/a/<id>/copy               # into your Open Artifacts folder
open-artifacts import https://openartifacts.net/a/<id> --folder ./deck    # the share page's own link works too
```

- The copy is a new artifact of this computer, with an id of its own. Nothing of the share comes along (no link back,
  no history, no comments), and the copy is not shared: changing it changes nothing on the web.
- It is made from the share's current files, as the share service serves them. Each file's size and sha256 are checked
  against the share's list, and any failure (a file that does not match, a link that stopped answering, a copy over
  the size limits) writes nothing.
- A type of this computer must open it: the copy of a type you do not have is refused (`type_missing`).
- A share that [went as a page made with its type's page](#a-type-the-share-service-does-not-show) is that type's
  artifact again where a type with the uid it names is here: the type's `index.html` and `artifact-type/` are left out,
  and it follows the type from then on. Otherwise the copy is a page that keeps the type's page as it was shared, its
  marker's `flattenedFrom` names the type, and the copy's notes say which type it was and, when it was installed from an
  address, the command to install it; install it and import the link again to have the type's artifact. A type that is
  here but turned off counts as not here: the copy is such a page, and its notes say to turn the type on
  (`open-artifacts types enable <id>`, or **Settings → Types**) and import the link again. Such a page keeps the
  capabilities a copied page may have (its data, comments, who is viewing, …), not a model, connectors or other sites.
- `_artifact.json` is read, not kept as a file. The template it names stays with the copy, in its marker (`template`)
  and in the library, as it does for a duplicate: the copy says which template it was made with.
- It is refused when the owner turned copies off (`copy_not_allowed`), sharing stopped (`not_found`) or the share
  service took the share down (`removed`).
- Making a copy needs no account and no sign-in. Only the requests themselves go to the service: no token, no cookie.
  Any `https` share service works; plain `http` only on this computer (`localhost`, `127.0.0.1`).

`open-artifacts import` and the home page's Import from link also take the link of a design canvas, a slide deck, a
design system or a page shared on claude.ai, which does not go through a share service: see
[Bring a design over from claude.ai](types/design.md#bring-a-design-over-from-claudeai),
[Bring a deck over from claude.ai](types/slides.md#bring-a-deck-over-from-claudeai),
[Bring a design system over from claude.ai](types/design-system.md#bring-a-design-system-over-from-claudeai) and
[Bring a page over from claude.ai](types/page.md#bring-a-page-over-from-claudeai).

## Settings

Where artifacts are shared to is in `sharing` in your own settings file (`~/.agents/open-artifacts/settings.json`). A
project's settings file cannot set it (`config list` names it as ignored): a repository does not get to add a site or turn
sharing on.

| Key | Default | Means |
| --- | --- | --- |
| `sharing.enabled` | `true` | `false` turns sharing to the web off on this computer: nothing new is shared or updated on any site, automatic sharing stops, the Share panel no longer offers it, and what is already shared keeps working. You can still stop it (`share <id> --stop`, or Stop in the panel), see it (`share list`) and read it again (`--refresh`). Sharing on this network is not affected. |
| `sharing.defaultSite` | unset | The site used when none is named: a site's name, or `official`. Unset: [as above](#the-default-site). `""`: none, every share names its site (`site default --clear`). |
| `sharing.autoShare` | `manual` | `auto`: every artifact created from then on is shared to the default site by itself ([above](#automatic-sharing)). `manual`: only what you share. |
| `sharing.sync` | `auto` | `auto`: [local copies](#a-local-copy-on-your-computer) sync by themselves. `manual`: only when you ask. |
| `sharing.syncEvery` | `0` | With `sync` at `auto`, the minutes between checks of the sites in the background, 5 to 1440. `0`: none. |
| `sharing.sites.<name>.url` | | The address of a site that only takes snapshots, or of a Link site whose own address differs from its Link endpoint. (A site connected through the Link has its Link address in `remotes.json`; `official` has none.) |
| `sharing.sites.<name>.enabled` | `true` | `false` turns the site off ([above](#turning-a-site-off)). |
| `sharing.sites.<name>.agentMayPublish` | `false` | In protected mode let an agent publish and withdraw live artifacts on this site with `open-artifacts site <name> --agent-may-publish on\|off`. See [Agent permissions](#agent-permissions). |
| `sharing.sites.<name>.addedAt` | | When you added it (ISO), for the fixed order of the sites. |

```bash
open-artifacts config set sharing.enabled false
open-artifacts config set sharing.defaultSite work
open-artifacts config set sharing.autoShare auto
open-artifacts config set sharing.syncEvery 30
open-artifacts config unset sharing.defaultSite
```

`config set` takes `sharing.enabled`, `sharing.defaultSite`, `sharing.autoShare`, `sharing.sync` and
`sharing.syncEvery`; sites themselves are added and changed with `open-artifacts site …`, `agentMayPublish` with
`open-artifacts site <name> --agent-may-publish on|off` (shown in `site list` as `agents may share` and in `site
status`). `config list` shows these keys, with where each value comes from.

### The older keys

The keys from before sites are still read, and an install, an older app or your own file keeps working. A new key wins
over the older one it replaces; nothing is rewritten: when you change something, the daemon writes the new key and leaves
the older one as it is.

| Older key | Now | How it is read |
| --- | --- | --- |
| `share.enabled` | `sharing.enabled` | Read while `sharing.enabled` is unset. `config set share.enabled` writes `sharing.enabled`. |
| `share.endpoint` | `sharing.defaultSite` and a site | The share service. An address other than the official one is read as a site named after its host, and as the default site while none is chosen. `config set share.endpoint <url>` makes that address the default site: the official site for its own address, else the site you already have at that address, else a new one. `config get share.endpoint` gives the address of the site a snapshot goes to when none is named. |
| `cloud.default` | `sharing.defaultSite` | Read while it is unset. `remote default` writes `sharing.defaultSite`. |
| `cloud.publish` | `sharing.autoShare` | Read while it is unset. `remote auto on\|off` writes `sharing.autoShare`. |
| `remotes.<name>.agentMayPublish` | `sharing.sites.<name>.agentMayPublish` | Read while the new one is unset. |

`config unset sharing.enabled` and `sharing.autoShare` also remove `share.enabled` and `cloud.publish`, so that older value
does not come back. An install can preset the default site and turn the official site off for everyone on a computer
(`OPEN_ARTIFACTS_DEFAULT_SITE`, `OPEN_ARTIFACTS_OFFICIAL_SITE=0`, in the environment or `preset.json`; see [Connecting your
computers and agents](connecting-agents.md#set-computers-up-in-advance)); what you choose in the settings wins over a
preset.

## Deleting a shared artifact

Deleting moves the artifact to the trash and keeps its folder, so it can be restored; its link keeps working. The
delete confirmation, the undo bar and the agent's answer say so. To take the link down, stop sharing first, or stop it
later at the share service's site (Manage all shares). Restoring the artifact picks its share up again.

## Agent permissions

Choose [Settings → Access & limits → Agent permissions](settings.md#agent-permissions) for this library.

- **Protected** lets agents read status and open the Share panel. For just one site, run
  `open-artifacts site work --agent-may-publish on`. It allows live `publish`, `unpublish`, `Artifact share` with
  `cloud: "work"` and plain live `share --site work` and `--stop`. Invitations, conversions, types and live rows
  need separate permissions. Use `off` to revoke the site grant.
- **Allow sharing** delegates network invitations and sharing, updating, publishing and stopping artifacts and
  folders. Check the recipient, role and site. Deleting an artifact leaves its link active.
- **Full access** additionally delegates administration, including managing sites and explicitly sending live rows
  (`--data`) or a type (`--with-type`). Only you can change agent permissions. The daemon records who asked in its
  audit log.

To open your whole library on another device you control, use [owner access over HTTPS](settings.md#open-your-library-over-https).

## For agents

- Check `open-artifacts config get agentAccess`. Treat an unknown level as protected. Act only on explicit
  instructions in the conversation. On refusal, open `Artifact {action: "open", url, panel: "share"}` for the person.
- With sharing or full access use `open-artifacts share <id> --site <site>` or `folder share`. For a LAN invitation use
  `Artifact {action: "share", url, lan: true, role: "viewer"}`. Give the person only the requested link. Use
  `lan: false` to stop network sharing for that artifact. A `web_share` on deletion means the link still works.
- A share answer of `scope_missing` means this computer has to be connected to the site again: the person runs
  `open-artifacts site login <site>`. An answer of `upgrade_required` means the person's plan there does not have it:
  tell them and give them the address it carries (`current.url`); do not try another way.
- You may read the state: `open-artifacts share <id> --status --json` (the sharing on every site), `open-artifacts site
  list --json` (the sites and what each offers), `open-artifacts share list --site <site> --json`.
- A copy link (`https://…/a/<id>/copy`, or a share page's link `https://…/a/<id>`) the person gives you is an artifact
  someone shared: `Artifact {action: "import", source: "<the link>"}` makes a local copy of it and opens it for them.
  Making a copy shares nothing.
