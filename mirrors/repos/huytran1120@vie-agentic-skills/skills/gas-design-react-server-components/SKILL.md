---
name: gas-design-react-server-components
description: Use for /gas-design-react-server-components. Use when designing a React Server Components app (Next.js App Router or similar) and deciding which parts render on the server and where the client boundary goes.
category: design
author: SDF-01
license: MIT
source: upstream
source_repo: https://github.com/SDF-01/GloriousAgentSkills
---

# Server Components and the client boundary

Server Components render ahead of time on the server and send no component JavaScript to the browser. Client Components, marked with `'use client'`, hydrate and handle interaction.

## Workflow

1. Start everything as a Server Component. Fetch data where it is rendered.
2. Mark a component `'use client'` only when it needs state, Effects, event handlers, or browser APIs.
3. Push the boundary down to the leaf: the page stays on the server, the `LikeButton` is the client island.
4. Pass serializable props across the boundary (strings, numbers, plain objects, Promises, Server Functions). Not class instances or arbitrary functions.
5. Pass server-rendered UI into client components as `children` so it stays server-rendered.

```tsx
// app/product/[id]/page.tsx (Server Component)
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await db.product.find(id);
  return (
    <ProductLayout>
      <ProductDetails product={product} />
      <AddToCart productId={product.id} /> {/* 'use client' leaf */}
    </ProductLayout>
  );
}
```

## Design implications

- Skeletons and streaming come for free with Suspense boundaries (`gas-design-react-suspense`).
- Interactive design-system components (dialogs, menus) are client components. Wrap them thinly and keep page layout on the server.
- Theme providers are client components; render them high but pass the page as `children`.

## Pitfalls

- Putting `'use client'` at the top of the layout, which turns the whole tree into client code.
- Importing server-only modules (DB clients, secrets) from a client file. Use the `server-only` package to make that fail at build time.
- Treating `'use server'` as "this runs on the server". It marks Server Functions callable from the client, which are public endpoints and need auth checks.

## Checklist

- [ ] Every `'use client'` file has a reason (state, handlers, browser API)
- [ ] Client boundaries are leaves, not layouts
- [ ] Props across the boundary are serializable
- [ ] Server Functions validate input and check auth

## Sources

- React docs, Server Components: https://react.dev/reference/rsc/server-components
- React docs, 'use client': https://react.dev/reference/rsc/use-client
