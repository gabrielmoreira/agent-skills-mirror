---
name: gas-design-apple-buttons
description: Use for /gas-design-apple-buttons. Use when designing or reviewing buttons in Apple-style interfaces: style, content, and role, prominent versus secondary styles, 44x44 pt hit regions, press states, destructive and cancel roles, and SwiftUI button styles.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Button design, the Apple way

The HIG frames every button as three attributes: **style** (size, color, shape), **content** (symbol, text, or both), and **role** (normal, primary, cancel, destructive).

## Rules from the HIG

- **Hit region of at least 44x44 pt** (60x60 pt in visionOS), whatever the visible size.
- **Always include a press state** for a custom button, or it feels unresponsive.
- **Use a prominent style for the most likely action**, and keep prominent buttons to one or two per view.
- **Use style, not size, to mark the preferred option** among a set. Same-size buttons read as a coherent set.
- **Labels start with a verb** when text is clearer than an icon ("Add to Cart"). Familiar actions get familiar symbols.
- **Primary role** goes to the most likely, nondestructive choice; it responds to Return. **Never make a destructive action primary**, because people press prominent buttons without reading.
- **Destructive role** uses system red. **Cancel role** dismisses.
- For actions that take time, show an activity indicator inside the button, optionally with a changed label ("Checking out...").
- macOS: append an ellipsis when the button opens another window or view for more input.

## SwiftUI

```swift
VStack(spacing: 12) {
    Button("Continue") { next() }
        .buttonStyle(.borderedProminent)   // the one prominent action
        .controlSize(.large)
    Button("Not Now", role: .cancel) { dismiss() }
        .buttonStyle(.bordered)
    Button("Delete Draft", role: .destructive) { confirmDelete = true }
}
// On OS versions with Liquid Glass, .buttonStyle(.glass) and .glassProminent are available
// for controls in the functional layer. Check availability for your deployment target.
```

## Checklist

- [ ] Each view has at most one or two prominent buttons
- [ ] Hit regions at least 44x44 pt
- [ ] Custom buttons have pressed, disabled, and focus states
- [ ] Destructive actions are never primary and usually confirmed or undoable (`gas-design-ix-undo`)
- [ ] Labels are verbs or familiar SF Symbols with accessibility labels
- [ ] Long actions show progress inside the button

## Sources

- HIG, Buttons: https://developer.apple.com/design/human-interface-guidelines/buttons
- SwiftUI Button: https://developer.apple.com/documentation/swiftui/button
- SwiftUI ButtonStyle: https://developer.apple.com/documentation/swiftui/buttonstyle
- SwiftUI glass button style: https://developer.apple.com/documentation/swiftui/primitivebuttonstyle/glass
