import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createStore } from '../js/storage.js';

function fakeStorage(raw, { full = false } = {}) {
  const data = new Map(raw === undefined ? [] : [['todos', raw]]);
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem(key, value) {
      if (full) throw new Error('QuotaExceededError');
      data.set(key, value);
    },
  };
}

const NOW = new Date('2026-12-23T10:00:00Z');
const BACKUP = 'todos-sicherung-2026-12-23T10:00:00.000Z';

test('Regression: unbrauchbare Rohwerte werden gesichert statt übernommen', () => {
  for (const raw of ['{kaputt', '{}', 'null', '[{"id":1}]', '']) {
    const storage = fakeStorage(raw);
    const result = createStore(() => storage).load(NOW);
    assert.deepEqual(result, { todos: [], problem: 'damaged', raw }, raw);
    assert.equal(storage.data.get(BACKUP), raw);
    assert.equal(storage.data.get('todos'), '[]');
  }
});

test('meldet den Schaden nur einmal', () => {
  const storage = fakeStorage('{kaputt');
  const store = createStore(() => storage);
  store.load(NOW);
  assert.equal(store.load(NOW).problem, null);
});

test('überschreibt beschädigte Daten nicht, solange die Sicherung scheitert', () => {
  const storage = fakeStorage('{kaputt', { full: true });
  const store = createStore(() => storage);
  assert.equal(store.load(NOW).problem, 'locked');
  storage.setItem = (key, value) => storage.data.set(key, value);
  assert.equal(store.save([]), false);
  assert.equal(storage.data.get('todos'), '{kaputt');
});

test('kommt ohne Speicher aus', () => {
  const store = createStore(() => { throw new Error('SecurityError'); });
  assert.deepEqual(store.load(), { todos: [], problem: 'unavailable' });
  assert.equal(store.save([]), false);
});

test('liest zurück, was gespeichert wurde', () => {
  const store = createStore(() => storage);
  const storage = fakeStorage();
  assert.deepEqual(store.load(), { todos: [], problem: null });
  const todos = [{ id: 1, title: 'A', description: '', dueDate: '', responsible: '', priority: 1, complete: true }];
  assert.equal(store.save(todos), true);
  assert.deepEqual(store.load(), { todos, problem: null });
});
