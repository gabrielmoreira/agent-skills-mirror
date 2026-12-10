---
name: gas-design-react-testing
description: Use for /gas-design-react-testing. Use when testing React UI the way users use it, with Testing Library queries by role and label, user-event interactions, and axe checks, so tests also guard accessibility.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Testing UI by behavior

Tests that query by role and accessible name break when the UI breaks for users, not when a class name changes.

## Workflow

1. Render the component with realistic providers (theme, router, query client).
2. Query in the Testing Library priority order: `getByRole`, `getByLabelText`, `getByPlaceholderText`, `getByText`, then `getByTestId` as a last resort.
3. Interact with `@testing-library/user-event`, which fires the full event sequence.
4. Assert on what the user sees or hears: text, roles, `aria-*` state.
5. Run an automated accessibility check (axe) on key states. It catches a portion of issues, not all.
6. Cover visual states separately with stories and visual regression (`gas-design-ds-visual-regression`).

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

test('shows an error for a bad email', async () => {
  const user = userEvent.setup();
  render(<EmailForm />);
  await user.type(screen.getByRole('textbox', { name: /email/i }), 'nope');
  await user.click(screen.getByRole('button', { name: /save/i }));
  expect(await screen.findByRole('alert')).toHaveTextContent(/enter an email/i);
});
```

## Pitfalls

- Snapshot tests of whole component trees that everyone updates without reading.
- `getByTestId` everywhere, which hides missing labels.
- Testing implementation details (state values, internal methods).

## Checklist

- [ ] Queries by role and name first
- [ ] Interactions via user-event
- [ ] Error, empty, loading, and success states tested
- [ ] axe check on main states

## Sources

- React Testing Library intro: https://testing-library.com/docs/react-testing-library/intro/
- Testing Library query priority: https://testing-library.com/docs/queries/about/#priority
- axe-core: https://github.com/dequelabs/axe-core
