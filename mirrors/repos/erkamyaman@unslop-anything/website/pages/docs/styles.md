---
title: "Styles"
description: "Four ready-made design systems for a treatment, Material You, iOS native, monochrome and editorial, and what they keep."
---

A style is a design system you pick by name. The skill still reviews first and fixes what blocks people. The style then decides type, color roles, spacing and components.

```text
/unslop-anything style material-you
/unslop-anything monochrome
```

<div class="looks"><figure><figcaption>material-you</figcaption><img src="/img/styles/material-you.avif" width="712" height="1512" loading="lazy" alt="The app in Material 3: the overdue loan in a pink container with a filled Renew button, the other loans as a list and a navigation bar" class="shot"></figure><figure><figcaption>ios-native</figcaption><img src="/img/styles/ios-native.avif" width="712" height="1512" loading="lazy" alt="The app in the iPhone style: a large Due back title, grouped lists, a teal Renew button and a floating tab bar" class="shot"></figure><figure><figcaption>monochrome</figcaption><img src="/img/styles/monochrome.avif" width="712" height="1512" loading="lazy" alt="The app in black and white: a 60 cent late fee in large figures, thin lines between rows and one teal Renew button" class="shot"></figure><figure><figcaption>editorial</figcaption><img src="/img/styles/editorial.avif" width="712" height="1512" loading="lazy" alt="The app set like a magazine: a serif headline that says one book is overdue, books with authors and dates, and one teal Renew button" class="shot"></figure></div>

One app in all four styles, drawn by hand from the style files. The app is made up.

| Style | For | What it uses |
| --- | --- | --- |
| [material-you](https://github.com/erkamyaman/unslop-anything/blob/main/skills/unslop-anything/reference/styles/material-you.md) | Android apps | Material 3 colors grown from your brand color, its type and shape scales, its components |
| [ios-native](https://github.com/erkamyaman/unslop-anything/blob/main/skills/unslop-anything/reference/styles/ios-native.md) | iPhone and iPad apps | Apple’s fonts, symbols and semantic colors, grouped lists, one tint |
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
