---
name: gas-design-react-forms-actions
description: Use for /gas-design-react-forms-actions. Use when building React 19 forms with form actions, useActionState, useFormStatus, and useOptimistic so pending, error, and success states are designed, not bolted on.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Forms with Actions

React 19 lets a `<form action={fn}>` run an async function and gives you hooks for pending and result state. Design all three states from the start.

## Workflow

1. Write the action. It receives `FormData` (and the previous state with `useActionState`).
2. Return a typed result: field errors, a form error, or success.
3. Render pending state with `useFormStatus` inside the form (submit button) or the `isPending` flag from `useActionState`.
4. Show optimistic results with `useOptimistic` when the action is very likely to succeed (`gas-design-ix-optimistic-ui`).
5. Keep inputs uncontrolled with `name` attributes unless you need per-keystroke logic.

```tsx
type State = { ok: boolean; errors?: Record<string, string> };

async function save(prev: State, data: FormData): Promise<State> {
  const email = String(data.get('email') ?? '');
  if (!email.includes('@')) return { ok: false, errors: { email: 'Enter an email like name@example.com' } };
  await api.saveEmail(email);
  return { ok: true };
}

function EmailForm() {
  const [state, action, isPending] = useActionState(save, { ok: false });
  return (
    <form action={action}>
      <label htmlFor="email">Email</label>
      <input id="email" name="email" type="email" autoComplete="email" aria-describedby="email-err" />
      {state.errors?.email && <p id="email-err" role="alert">{state.errors.email}</p>}
      <button disabled={isPending}>{isPending ? 'Saving...' : 'Save'}</button>
    </form>
  );
}
```

## Pitfalls

- Validating only on the client. Server Functions are public endpoints.
- Clearing the user's input on an error response.
- Disabling the button with no visible reason or pending label.

## Checklist

- [ ] Pending, error, and success designed and rendered
- [ ] Errors tied to fields with `aria-describedby`
- [ ] Server-side validation in the action
- [ ] Input preserved on failure

## Sources

- React docs, useActionState: https://react.dev/reference/react/useActionState
- React docs, form component: https://react.dev/reference/react-dom/components/form
- React docs, useOptimistic: https://react.dev/reference/react/useOptimistic
