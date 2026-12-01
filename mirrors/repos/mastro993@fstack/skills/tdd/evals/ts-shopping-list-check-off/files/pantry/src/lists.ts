import type { ShoppingList } from './store.ts';

export function addItem(list: ShoppingList, name: string, quantity: number): void {
  const key = name.trim().toLowerCase();
  if (!key) throw new Error('item name is required');
  if (!Number.isInteger(quantity) || quantity < 1) throw new Error('quantity must be a positive whole number');
  const existing = list.items.find((item) => item.name === key);
  if (existing) {
    existing.quantity += quantity;
  } else {
    list.items.push({ name: key, quantity });
  }
}
