---
name: gas-design-hcd-screen-readers
description: Use for /gas-design-hcd-screen-readers. Use when testing a web UI with screen readers (VoiceOver, NVDA, JAWS, TalkBack): landmarks, headings, names, roles, states, live regions, and a repeatable test script.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Screen reader testing

## Setup

- macOS and iOS: VoiceOver (built in). Windows: NVDA (free) and JAWS. Android: TalkBack.
- Test the browser pairings your users use (WebAIM's survey shows common ones).

## Test script

1. **Landmarks**: list them (rotor or elements list). Expect header, nav, main, footer, with labels when repeated.
2. **Headings**: one `h1`, logical levels, headings describe sections.
3. **Navigate by Tab**: each control announces name, role, and state ("Notifications, switch, on").
4. **Forms**: labels read with fields; errors announced; required stated.
5. **Dynamic updates**: toasts, validation, loaded results announced via live regions.
6. **Dialogs**: focus moves in, background not reachable, title announced.
7. **Images**: informative alt text; decorative ones silent.
8. **Custom widgets**: follow the APG keyboard model (`gas-design-react-aria`).

## Checklist

- [ ] Landmarks and headings structure correct
- [ ] Every control has name, role, state
- [ ] Dynamic changes announced
- [ ] Tested with at least two screen reader and browser pairs

## Sources

- WebAIM, Designing for Screen Reader Compatibility: https://webaim.org/techniques/screenreader/
- WebAIM, Screen Reader User Survey #10: https://webaim.org/projects/screenreadersurvey10/
- NV Access (NVDA): https://www.nvaccess.org/
- Apple VoiceOver User Guide: https://support.apple.com/guide/voiceover/welcome/mac
