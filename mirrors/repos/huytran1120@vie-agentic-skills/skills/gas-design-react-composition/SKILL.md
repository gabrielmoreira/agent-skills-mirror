---
name: gas-design-react-composition
description: Use for /gas-design-react-composition. Use when a component API is growing boolean props and you need composition patterns (children, slots, compound components, asChild) that keep design-system components flexible.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Composition over configuration

A component with `showIcon`, `iconPosition`, `hasFooter`, `footerAlign`, and `variant2` is asking to be composed.

## Patterns

**Children and slots**

```tsx
<Card>
  <CardHeader><CardTitle>Plan</CardTitle></CardHeader>
  <CardContent>...</CardContent>
  <CardFooter><Button>Upgrade</Button></CardFooter>
</Card>
```

**Compound components with shared context**

```tsx
const TabsCtx = createContext<{ value: string; set: (v: string) => void } | null>(null);
export function Tabs({ value, onValueChange, children }: Props) {
  return <TabsCtx.Provider value={{ value, set: onValueChange }}>{children}</TabsCtx.Provider>;
}
export function TabsTrigger({ value, children }: { value: string; children: ReactNode }) {
  const ctx = useContext(TabsCtx)!;
  return <button role="tab" aria-selected={ctx.value === value} onClick={() => ctx.set(value)}>{children}</button>;
}
```

**`asChild` (Radix Slot)** merges behavior onto the child element so a `Button` can render a link without nesting interactive elements:

```tsx
<Button asChild><a href="/pricing">Pricing</a></Button>
```

## Rules

- Prefer variants for visual differences (`gas-design-tailwind-component-variants`) and composition for structural ones.
- Controlled and uncontrolled: accept `value`/`onValueChange` and `defaultValue`.
- Forward `ref` (a regular prop in React 19) and spread remaining props onto the root element.
- For accessible behavior (focus, keyboard, ARIA) build on a primitive library instead of hand-rolling (`gas-design-shadcn-primitives`, `gas-design-react-aria`).

## Pitfalls

- A `<button>` inside an `<a>`: invalid nesting and broken keyboard behavior.
- Compound parts that crash outside their parent with no error message.
- Render props for things `children` handles.

## Checklist

- [ ] No more than a few boolean props per component
- [ ] Structural options expressed as children or parts
- [ ] Controlled and uncontrolled modes supported where it matters
- [ ] Refs and rest props reach the DOM element

## Sources

- Radix Primitives, Composition guide: https://www.radix-ui.com/primitives/docs/guides/composition
- React docs, Passing Data Deeply with Context: https://react.dev/learn/passing-data-deeply-with-context
