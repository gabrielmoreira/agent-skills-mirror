# Before the link goes public

These come from the day Bangkok went online. Each was invisible on the machine it was built on.

- **Test shaders with the compiler of Windows** (`npm run check:windows`) after any change to a shader. Browsers there translate WebGL to
  Direct3D. Some of our shaders took over a minute, so Windows reset the graphics card and nine in ten visitors on Windows never saw the city.
  On a Mac everything was fine. Slow for that compiler: `texture2D` and `dFdx` inside branches and loops (use `textureLod`), long chains of
  materials in one shader, functions called many times, since each call is copied in. Keep every shader under 3 seconds there. `WIN` in
  `js/shade/common.js` picks the slimmer versions, which phones get too; `?win=1` shows them on any computer.
- **Never draw with a program that is not ready.** `prepare()` in `js/engine.js` hands everything over first. If you add a material, make sure it
  is in the scene, or in `stages`, before the first picture. Whatever draws at start-up (baking a texture) must wait without blocking, as
  `studio()` in `js/trees.js` does.
- **Open the link in a background tab** and come back after half a minute. Tabs in the background get no animation frames; loading must go on.
- **Try a real phone, inside the app the link is posted in.** Browsers inside apps have less memory. A phone should need less than about 250 MB
  each of textures and buffers.
- **Do the sums on traffic.** Bangkok loads some 60 MB a visit, so 100 GB is about 1,600 visits. Without `--photos` a city is a tenth of that.
- **Measure who gets in, not who arrives.** Page views count people who left at the loading screen. `mark()` in `js/main.js` asks for small files
  called `mark/in-20.txt` (in the city within 20 seconds), `mark/left-50.txt` (gone at 50%) and `mark/lost.txt` (graphics card lost), so the
  host's own request log answers the question. It is off unless the page defines `window.va`, as Vercel's analytics snippet does.
- **Look at the link preview**: title, description and a picture of 1200 x 630.
