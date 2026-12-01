# pantry

The API behind the shopping list app. Node 24, no dependencies.

- `src/app.ts` routes requests to the domain code in `src/lists.ts`; lists live in `src/store.ts`.
- API tests drive `createApp().handle(...)` and live in `test/api.test.ts`. Unit tests sit next to the code (`src/*.test.ts`).

Run every test with `npm test`.
