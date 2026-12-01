import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { addItem } from './lists.ts';
import type { ShoppingList } from './store.ts';

const emptyList = (): ShoppingList => ({ id: '1', title: 'Weekly shop', items: [] });

describe('addItem', () => {
  it('adds an item with its quantity', () => {
    const list = emptyList();
    addItem(list, 'Milk', 2);
    assert.deepEqual(list.items, [{ name: 'milk', quantity: 2 }]);
  });

  it('adds to the quantity of an item already on the list', () => {
    const list = emptyList();
    addItem(list, 'milk', 1);
    addItem(list, ' Milk ', 2);
    assert.deepEqual(list.items, [{ name: 'milk', quantity: 3 }]);
  });

  it('rejects a quantity below one', () => {
    assert.throws(() => addItem(emptyList(), 'milk', 0), /positive whole number/);
  });

  it('rejects a blank name', () => {
    assert.throws(() => addItem(emptyList(), '  ', 1), /name is required/);
  });
});
