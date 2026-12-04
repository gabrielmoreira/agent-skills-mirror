# PDF and PowerPoint export

`node export.cjs && python export.py` (after a final `build.py`).

**export.cjs** captures every slide at 2400×1350 in its final state (videos paused on a representative frame, the demo on
its second stop, theater off), opens every zoomable thumbnail in the deck's own zoom view and captures it, and records the
rectangle of every link and video. It then writes the **PDF**:
- one page per slide, then one page per enlarged view right after its slide (readable forms, diagrams, clips);
- the demo stops as extra pages (frames from the MP4, with their explanation), after the demo slide;
- clickable links: external URLs (sources, References, replays, go-further), speaker contacts (`mailto:`, Teams chat, LinkedIn), thumbnail → its enlarged page → back,
  "+N in References" → References page, demo chapters → stop pages.

**export.py** writes the **PPTX** (16:9, image per slide):
- the real MP4s laid over each video area (click to play), poster = the captured frame, so nothing moves;
- after the demo slide, a full-screen version of the demo video;
- transparent hotspots with hyperlinks (external) and slide jumps (References, zoom slides);
- enlarged views as hidden slides opened from their thumbnail (on video thumbnails, from the caption, so a click on the
  video still plays it) and closed by a click; `deck.json pptx.sequentialZooms` lists galleries whose views follow in sequence;
- speaker notes.

Verify: PDF link annotations (pypdf), PowerPoint opens the file without repair (on Windows: COM `PowerPoint.Application`,
count hyperlinks and movies, export a slide to PNG). Share the PDF; the PPTX contains speaker notes.
Slides are images: edit the HTML and re-export rather than editing in PowerPoint.
