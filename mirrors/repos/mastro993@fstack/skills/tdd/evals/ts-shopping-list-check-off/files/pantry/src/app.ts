import { addItem } from './lists.ts';
import { ListStore } from './store.ts';

export type Request = { method: string; path: string; body?: unknown };
export type Response = { status: number; body: unknown };

const notFound = (error: string): Response => ({ status: 404, body: { error } });

export function createApp(store: ListStore = new ListStore()) {
  return {
    handle(req: Request): Response {
      const parts = req.path.split('/').filter(Boolean);
      if (parts[0] !== 'lists') return notFound('not found');

      if (parts.length === 1 && req.method === 'POST') {
        const { title } = (req.body ?? {}) as { title?: string };
        if (!title) return { status: 400, body: { error: 'title is required' } };
        return { status: 201, body: store.create(title) };
      }

      const list = parts[1] ? store.get(parts[1]) : undefined;
      if (!list) return notFound('list not found');

      if (parts.length === 2 && req.method === 'GET') {
        return { status: 200, body: list };
      }

      if (parts.length === 3 && parts[2] === 'items' && req.method === 'POST') {
        const { name = '', quantity = 1 } = (req.body ?? {}) as { name?: string; quantity?: number };
        try {
          addItem(list, name, quantity);
        } catch (error) {
          return { status: 400, body: { error: (error as Error).message } };
        }
        return { status: 201, body: list };
      }

      return notFound('not found');
    },
  };
}
