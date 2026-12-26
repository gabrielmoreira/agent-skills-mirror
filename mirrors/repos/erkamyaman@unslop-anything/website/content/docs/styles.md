title: Styles
nav: Styles
group: Use it
path: /docs/styles/
description: Four ready-made design systems for a treatment, Material You, iOS native, monochrome and editorial, and what they keep.
---
A style is a design system you pick by name. The skill still reviews first and fixes what blocks people. The style then decides type, color roles, spacing and components.

```text
/unslop-anything style material-you
/unslop-anything monochrome
```

<figure><img src="/img/styles.avif" width="1600" height="930" loading="lazy" alt="A made-up reading app in four styles, each with the same teal Renew button: Material 3 with an error container, iOS with a large title and grouped list, monochrome with hairline rows, and editorial with a serif headline"><figcaption>What each style aims for, drawn by hand from the style files. The app is made up.</figcaption></figure>

| Style | For | What it uses |
| --- | --- | --- |
| [material-you](https://github.com/erkamyaman/unslop-anything/blob/main/skills/unslop-anything/reference/styles/material-you.md) | Android apps | Material 3 colors grown from your brand color, its type and shape scales, its components |
| [ios-native](https://github.com/erkamyaman/unslop-anything/blob/main/skills/unslop-anything/reference/styles/ios-native.md) | iPhone and iPad apps | Apple's fonts, symbols and semantic colors, grouped lists, one tint |
| [monochrome](https://github.com/erkamyaman/unslop-anything/blob/main/skills/unslop-anything/reference/styles/monochrome.md) | Tools people use all day | Black, white and grays, one accent with a job, dense type, thin lines |
| [editorial](https://github.com/erkamyaman/unslop-anything/blob/main/skills/unslop-anything/reference/styles/editorial.md) | Reading apps and content sites | A serif for headlines, a real type scale, a comfortable line length |

## What a style keeps

- **Your brand.** The brand color stays the accent, or the color the palette grows from. The logo and your display typeface stay. Replacing them takes your word.
- **Your platform.** Material is for Android and iOS native is for iPhone. In a cross-platform app each side gets its own, unless you ask for one look.
- **Your content.** Cover the logo, and the screen should still look like your app.
- **The floor.** Touch targets, contrast, text size, focus and every state hold in every style.

## Before the first edit

A style always waits for your answer. It lists the tokens it will change and the files they live in. A changed token affects every screen that uses it, so it also names the screens outside the ones you asked for.

The style is written into the [chart](/docs/chart/). Later reviews check the app against it.
