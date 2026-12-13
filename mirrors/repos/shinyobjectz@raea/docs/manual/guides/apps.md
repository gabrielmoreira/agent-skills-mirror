---
title: "Apps on the web target"
summary: "Write a desktop app as one React file, drawn by Blitz on Bevy, check it headless with scripted steps, and bundle it as a Mac app."
order: 3
sources: ["docs/targets.feature", "apps/targets/src", "sdk/ui/src/app.ts"]
---

An app is a React file with a default export: DOM elements, with inline `style` or Tailwind `className`, on raea's
UI layer. It runs on the web target: Blitz on Bevy, a browser engine that draws every pixel itself on the GPU, with
all of CSS (grid included), web npm UI packages, CSS transitions and the 3D world. It uses neither the operating
system's widgets nor a browser. A video or a game is a composition, not an app.

## A sign-in card

This app uses only Tailwind classes:

```tsx
import { useState } from "react";

export default function SignIn() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const ready = email.includes("@") && code.length === 6;
  return (
    <div data-testid="page" className="flex min-h-screen flex-col items-center bg-zinc-50 p-6">
      <div className="flex w-full max-w-lg flex-col gap-5 rounded-xl border border-zinc-200 bg-white p-6 shadow-sm">
        <span className="text-lg font-semibold text-zinc-900">Sign in</span>
        <input data-testid="email" value={email} onChange={(e) => setEmail((e.target as HTMLInputElement).value)}
          className="h-9 rounded-md border border-zinc-300 px-3 text-sm focus:ring-2 focus:ring-blue-500/30" />
        <input data-testid="code" value={code} onChange={(e) => setCode((e.target as HTMLInputElement).value)}
          className="h-9 rounded-md border border-zinc-300 px-3 text-sm focus:ring-2 focus:ring-blue-500/30" />
        <button data-testid="submit" disabled={!ready}
          className="h-9 rounded-md bg-zinc-900 px-4 text-sm font-medium text-white transition-opacity disabled:opacity-50">
          Sign in
        </button>
      </div>
    </div>
  );
}
```

Unlike a composition, an app is interactive, so `useState` and event handlers work as in any React app.

## Its window

Say the window in the app's own file, as a literal:

```tsx
export const app = { title: "Notes", size: [480, 640], minSize: [360, 480] };
```

With no `app` export, the window is 800 by 600 and takes the file's name.

## Run, check and bundle

```sh
raea app run signin.tsx                       # opens it in a window
raea app check signin.tsx --png out/          # runs it headless and writes a PNG after each step
raea app bundle signin.tsx -o SignIn.app      # makes a Mac app
```

Give the check its input as steps in the app's file, finding elements by `data-testid`:

```tsx
export const steps = [{ press: "email" }, { type: "ada@example.com", into: "email" }, { type: "123456", into: "code" }, { press: "submit" }];
```

or as `--script steps.json`. The check writes `00-mount.png`, then a PNG after each step, and `tree.json` with each
element's role, label, text and box. Read the PNGs. The check passes when the page draws every step without an error.

## Signing

`raea app bundle` signs ad hoc unless you give it your own identity:

```sh
raea app bundle signin.tsx -o SignIn.app --identity "Developer ID Application: Your Name (TEAMID)" --notarize PROFILE
```

`PROFILE` is a `notarytool` keychain profile. raea always signs with your identity, never its own.

## Host calls

`call` and `callSync` from `@raea/ui/wire` reach the host: `net.fetch`, `net.ws.*`, `net.storage.*`,
`net.clipboard.*`, `os.open` (http, https and mailto), `fs.pick`, `fs.save`, `fs.read`, `fs.write` and
`dialog.message`. In a headless check, a step answers a dialog: `{ pick: ["a.txt"] }`, `{ save: "out.txt" }`,
`{ dialog: 0 }`.
