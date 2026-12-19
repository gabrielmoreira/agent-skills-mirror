# Editable Video Studio

Start `popost video preview project --edit` in a persistent background process. Use its returned URL, verify `/api/state`,
and load the page before delivery. `--cloud off` keeps every save local.

Studio edits the existing `video.json`; it does not maintain a second timeline document. Preview selection, timeline clips,
and the Elements list address the same source object. Media groups shots and imported source files in one tab. Subtitles
have individual selectable clips. Selecting an element or subtitle in the sidebar reveals its visible frame and links the preview outline, timeline highlight and inspector. The inspector stays collapsed until something is selected; Escape or an empty timeline click clears the selection. Elements exposes editable scene content marked with `data-slot`; rasterized text inside
an existing video is not an editable text element.

The timeline starts with a fitted shot overview. Layers reveals the visual and caption lanes; selecting an element also
reveals these lanes. Shots are shown above their layers. Drag a shot to reorder it, or use Earlier / Later; drag an
item or audio clip to move it and its handles to trim it. Snap can be toggled. Shot duplication includes its owned
visuals and caption cues. Layer ordering controls change the source stacking ranks. Each completed operation is one
undo step; a cancelled pointer drag does not save.

The same source identity selects the preview outline, timeline clip, left sidebar and right inspector. Selecting a
caption opens Subtitles; selecting a visual or exposed scene field opens Elements; selecting a shot opens Media / Shots.
The inspector puts content and typography first, with pixel geometry, seconds and motion in its advanced section.
Double-click native text or an exposed text field to edit it on the canvas; click away or use Cmd/Ctrl+Enter to save,
and Escape to cancel. Native images can be selected, resized and replaced through their material field. Exposed scene
image fields use the scene slot replacement controls. Text editing fits an overflowing native title into its existing
box by saving a smaller font size with the text, so preview, inspector and export agree and Undo restores both.

Shortening a shot keeps its scene-local spans within its new length and fits entrance/exit motion to the available
span. Incoming transitions and ordered caption cues are adjusted when shots change length or order. Explicit
cross-shot spans retain their intent. Splitting a scene preserves its animation clock through `base.offset` (seconds). A shot whose length follows the speech of
its clip (`"follow"`, `video-project.md`) is trimmed by the air after its last word: its duration field and the drag of its
end change `follow.tail`, and the build works out the length from what the clip says; splitting it gives both halves fixed
lengths.
Ordinary audio uses `in` in project frames; video-backed audio beds use source frames.

Cloud saving works as in image projects: with a connected account (API Key or device connection) the project syncs at
startup and after a three second quiet period, and `popost video render` syncs it too. Without an account, Save to Cloud
starts the full account connection (the device authorization of `popost auth login`): the control shows the device code
and a copyable link while it waits for the approval on popost.ai, then the account is connected, syncing starts and the
control reads "Cloud sync is on" (hover: to turn it off, go to Connections & API Key on the platform). The account's
cloud-sync switch lives on that page of popost.ai; while it is off nothing is synced and the control reads "Cloud sync
is off", a link to the page. Conflicts never overwrite a newer cloud revision automatically. The controls mirror the
image editor: waiting and uploading states, retries, conflict overwrite and an Open link after saving. Cloud actions first flush focused fields and pending JSON edits; an invalid local draft prevents upload. Every save also carries the project's cover and one still per shot (`.studio/stills/`: `cover.jpg`, and `f<frame>.jpg` for the middle frame of each shot), drawn on this machine when the project changed, because the web page and the hosted Studio draw nothing themselves: they show these pictures on the project card and the timeline. A machine that cannot draw them saves the project without them. The editor's `.studio/cloud.json` stores the stable project id, file upload receipts
and sync revision; it never stores credentials.

Video sync preserves the source document, scene HTML/CSS/scripts and referenced media. Files upload directly to signed
storage URLs and are reused by content hash. The web asset retains the complete editable project and can download it as
a ZIP; extract it and reopen its folder with the local Studio. This is source-project preservation; it does not regenerate
a flattened MP4 for every local text edit.

Export is a compact settings dialog for MP4 or an editable desktop draft. Selecting 4K while it is locked keeps the current resolution and shows a prompt in place (connect the account, or see the plans; both pages are opened by the local service in the system browser, never in the Agent's side panel; see `host-editor.md`, 「付费导出项」), and 4K selects itself once the account is paid. The local service verifies the entitlement again before rendering. Completed
exports remain in the project folder.

## Narrow windows (an agent's side panel)

Below 820 px of width the Studio has no column for the side panel: a rail button (Media, Elements, Subtitles, Code)
opens its panel as a drawer over the stage, and the close button, Escape, a click outside or the same rail button
closes it. Below 640 px the properties are a drawer too, opened with the Properties button above the stage once
something is selected, so a selection never takes the stage away. The top bar, the stage, the transport and the
timeline stay inside the window from 360 px up; the timeline's tools scroll sideways. At 820 px and wider the layout
is the three-column one.

## Reference comparison and account synchronization

Open a remake with `popost video preview P --edit --reference <original-video>`. The Studio preserves this reference inside the project and includes it in cloud synchronization, so reopening locally or in hosted Studio retains the side-by-side comparison. The reference appears on the left and the current editable video on the right, driven by the same timeline. A project that has a reference is a replication of it, so the Studio opens with the comparison on; a project without one opens with it off. The Compare button switches it, and the Studio keeps that choice for the project (in the browser) and opens it that way the next time. Where the two pictures are larger above each other than side by side (a landscape video in a narrow, tall panel), they are stacked, the reference on top. A project without reference footage shows a clear message when Compare is clicked; a cover image is not reference footage. Keep default cloud synchronization enabled. Authorized accounts sync automatically at startup and after edits, including when authorization completes after Studio opened. Without an account, Save to Cloud opens the same browser authorization flow as the image canvas.
