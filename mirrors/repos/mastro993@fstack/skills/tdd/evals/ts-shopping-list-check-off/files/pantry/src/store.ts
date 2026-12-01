export type Item = { name: string; quantity: number };

export type ShoppingList = { id: string; title: string; items: Item[] };

export class ListStore {
  lists = new Map<string, ShoppingList>();
  nextId = 1;

  create(title: string): ShoppingList {
    const list: ShoppingList = { id: String(this.nextId++), title, items: [] };
    this.lists.set(list.id, list);
    return list;
  }

  get(id: string): ShoppingList | undefined {
    return this.lists.get(id);
  }
}
