---
name: gas-design-shadcn-forms
description: Use for /gas-design-shadcn-forms. Use when building forms with shadcn/ui Field components, React Hook Form, and Zod, with labels, descriptions, inline errors, and accessible error wiring.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Forms with shadcn/ui

## Workflow

1. Define the schema once with Zod. Use it on the client for fast feedback and on the server for truth.
2. Wire React Hook Form with the Zod resolver.
3. Lay out each field with the shadcn field primitives (label, control, description, error) per the current docs. Older projects use the `Form`/`FormField` wrappers; keep whichever the repo already uses.
4. Validate on blur for most fields, on submit for the whole form, and re-validate on change once a field has an error (`gas-design-ix-validation`).
5. Show the submit pending state and a form-level error area.

```tsx
const schema = z.object({ email: z.string().email('Enter an email like name@example.com') });
type Values = z.infer<typeof schema>;

const form = useForm<Values>({ resolver: zodResolver(schema), mode: 'onBlur' });

<form onSubmit={form.handleSubmit(onSubmit)} noValidate>
  <Controller
    name="email"
    control={form.control}
    render={({ field, fieldState }) => (
      <Field data-invalid={fieldState.invalid}>
        <FieldLabel htmlFor="email">Email</FieldLabel>
        <Input id="email" type="email" autoComplete="email" aria-invalid={fieldState.invalid} {...field} />
        {fieldState.error && <FieldError errors={[fieldState.error]} />}
      </Field>
    )}
  />
  <Button type="submit" disabled={form.formState.isSubmitting}>Save</Button>
</form>
```

## Rules

- Visible labels always. Placeholders are hints, not labels (`gas-design-ix-forms`).
- Error text says how to fix, not just "invalid".
- Move focus to the first invalid field on submit.

## Pitfalls

- Validation only on change, which yells at users while they type.
- Errors shown in red only, with no icon or text (`gas-design-hcd-wcag`).
- Schema duplicated between client and server.

## Checklist

- [ ] One Zod schema shared client and server
- [ ] Every input has a label and `autoComplete` where relevant
- [ ] Errors linked with `aria-invalid` and described
- [ ] Focus moves to first error on submit

## Sources

- shadcn/ui, React Hook Form guide: https://ui.shadcn.com/docs/forms/react-hook-form
- shadcn/ui Field: https://ui.shadcn.com/docs/components/field
- React Hook Form: https://react-hook-form.com/
- Zod: https://zod.dev/
