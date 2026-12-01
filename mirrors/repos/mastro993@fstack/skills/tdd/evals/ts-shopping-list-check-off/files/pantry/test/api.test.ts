import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.ts';

const listWithItems = (...names: string[]) => {
  const app = createApp();
  const created = app.handle({ method: 'POST', path: '/lists', body: { title: 'Weekly shop' } });
  const id = (created.body as { id: string }).id;
  for (const name of names) {
    app.handle({ method: 'POST', path: `/lists/${id}/items`, body: { name } });
  }
  return { app, id };
};

describe('shopping list API', () => {
  it('creates a list', () => {
    const app = createApp();
    const res = app.handle({ method: 'POST', path: '/lists', body: { title: 'Weekly shop' } });
    assert.equal(res.status, 201);
    assert.deepEqual(res.body, { id: '1', title: 'Weekly shop', items: [] });
  });

  it('refuses a list without a title', () => {
    const res = createApp().handle({ method: 'POST', path: '/lists', body: {} });
    assert.equal(res.status, 400);
  });

  it('shows the items added to a list, in the order they were added', () => {
    const { app, id } = listWithItems('bread', 'milk');
    const res = app.handle({ method: 'GET', path: `/lists/${id}` });
    assert.equal(res.status, 200);
    assert.deepEqual(
      (res.body as { items: { name: string }[] }).items.map((item) => item.name),
      ['bread', 'milk'],
    );
  });

  it('answers 404 for a list that does not exist', () => {
    const res = createApp().handle({ method: 'GET', path: '/lists/42' });
    assert.equal(res.status, 404);
  });
});
