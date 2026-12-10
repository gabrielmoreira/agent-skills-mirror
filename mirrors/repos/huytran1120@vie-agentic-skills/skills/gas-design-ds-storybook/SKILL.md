---
name: gas-design-ds-storybook
description: Use for /gas-design-ds-storybook. Use when documenting and developing design-system components in Storybook: stories per state, args and controls, docs pages with usage guidance, and interaction and accessibility checks.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Storybook for design systems

## Workflow

1. **One stories file per component**, with a story per meaningful state: default, each variant, sizes, disabled, loading, error, long text, RTL.
2. **Args** for props so controls let designers explore.
3. **Docs page**: when to use, when not to use, do and don't examples, accessibility notes, related patterns (`gas-design-arch-pattern-language`).
4. **Interaction tests** with play functions for behavior (open, select, close).
5. **Accessibility addon** to run axe on every story.
6. **Visual tests** on top (`gas-design-ds-visual-regression`).

```tsx
import type { Meta, StoryObj } from '@storybook/react';
import { Button } from './button';

const meta = { component: Button, args: { children: 'Save' } } satisfies Meta<typeof Button>;
export default meta;
type Story = StoryObj<typeof meta>;

export const Primary: Story = { args: { variant: 'default' } };
export const Loading: Story = { args: { loading: true } };
export const LongLabel: Story = { args: { children: 'Save and continue to payment details' } };
```

## Checklist

- [ ] Story per state including edge cases
- [ ] Usage guidance with do and don't
- [ ] Interaction tests for behavior
- [ ] Accessibility checks on every story

## Sources

- Storybook docs: https://storybook.js.org/docs
- Storybook, Args: https://storybook.js.org/docs/writing-stories/args
- Storybook, Accessibility tests: https://storybook.js.org/docs/writing-tests/accessibility-testing
