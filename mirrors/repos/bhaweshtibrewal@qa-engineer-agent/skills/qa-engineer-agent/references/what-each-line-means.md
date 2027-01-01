# What each line of the page check means

Which lines cost you customers, what usually causes them and the fix. Sources read on 31 December 2026.

| Line | Who runs into it | Usual cause and fix |
|---|---|---|
| does not open | everybody | A deploy that failed, a sign-in in front of it. Fix before anything else |
| text that never shows up | everybody | A section fades in on scroll and the script never reached it. Let it start visible and only add the movement |
| no script: under half can be read | people on a bad connection, many robots that read pages | The same fade-in, or a page that is built in the browser. Render the words on the server |
| ad block: text is gone or a script fails | people who block scripts of other companies | Your code calls a tracker that is not there. `window.posthog?.capture(...)` |
| data fails: the page reads the same | everybody on the day your API is down | No message for it. Say what is missing and offer "Try again" |
| covered, cannot be pressed ("at the end of the scroll": it cannot be scrolled free) | people with a small laptop or phone | A cookie bar, a chat bubble or a sticky header on top of the button. Give the page padding of the same height |
| page scrolls sideways | phones | One element with a fixed width. The line names it. `min-width: 0`, `max-width: 100%` or let the row wrap |
| the same on narrow (320 px) | people who zoom in: [WCAG 1.4.10](https://www.w3.org/WAI/WCAG22/Understanding/reflow.html) uses 320 px, which is a 1280 px screen at 400% | As above |
| text is cut off | everybody, first in a longer language | A box with a fixed width or height. Let it grow |
| too small to tap and too close to the next | phones. [WCAG 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) asks for 24 x 24 px or enough space around | Padding on the link, not a larger icon |
| iPhones zoom in on this field | iPhones, known for years ([CSS-Tricks](https://css-tricks.com/16px-or-larger-text-prevents-ios-form-zoom/), not an Apple page) | 16 px text in the field on phones |
| field without a label, link without a name, picture without alt | people who listen to the page | `<label for>`, `aria-label`, `alt`. A placeholder is not a label. A picture that only decorates gets `alt=""` |
| dead links | everybody | A page that moved. The address is in the line |
| NOT CHECKED, this address sends the visitor to another page | nobody yet, the check never saw your page | A sign-in that ran out or a move to another host. Make the `--state` file again or give the new address |
| NOT CHECKED: the page stops answering | everybody on that page | A script that never ends. The browser tab would freeze too |
| link that goes nowhere | everybody | `href="#"` left from the draft |

## Order of repair

1. What stops a stranger from buying or signing up: does not open, covered, never shows up.
2. What makes the page look broken: sideways, cut off, pictures, dead links.
3. Labels and names. They are quick and somebody needs them.
4. LOOK lines last. Open the picture first and decide if it is a problem.

## Where the script is wrong or blind

- It opens Chromium only. An iPhone runs Safari: look at the page on a real one before a launch.
- It never clicks. A menu, a dialog or a form behind a button needs a run by hand or a written test.
- "Covered" may be a banner that goes away by itself. Text that moves can count as cut off.
- Colour contrast is not measured here.
- Addresses that sound like sign-out or delete are not opened. That list of words is English.
