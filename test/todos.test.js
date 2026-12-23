import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  addTodo, countTodos, editTodo, filterTodos, groupByDueDate, insertTodo, removeTodo, restoreTodos, setComplete,
} from '../js/todos.js';

const make = (...entries) => entries.reduce((todos, fields, i) => addTodo(todos, fields, i + 1), []);

test('Regression: Details eines neuen Eintrags kommen beim Lesen an', () => {
  const saved = JSON.parse(JSON.stringify(addTodo([], { title: 'A', description: 'Text' })));
  assert.equal(restoreTodos(saved).todos[0].description, 'Text');
});

test('Regression: alte Einträge mit "details" bleiben lesbar', () => {
  const { todos, intact } = restoreTodos([
    { id: 1, title: 'A', details: 'alt', priority: 2 },
    { id: 2, title: 'B', details: 'alt', description: '', priority: 2 },
    { id: 3, title: 'C', details: 'alt', description: 'neu', priority: 2 },
  ]);
  assert.deepEqual(todos.map((todo) => todo.description), ['alt', 'alt', 'neu']);
  assert.equal('details' in todos[0], false);
  assert.equal(intact, true);
});

test('Regression: fehlende Priorität wird zu mittel', () => {
  assert.equal(restoreTodos([{ id: 1, title: 'A' }]).todos[0].priority, 2);
  assert.equal(addTodo([], { title: 'A', priority: '' })[0].priority, 2);
});

test('Regression: ein leerer Titel wird nicht gespeichert', () => {
  assert.throws(() => addTodo([], { title: '   ' }), TypeError);
  assert.throws(() => editTodo(make({ title: 'A' }), 1, { title: '' }), TypeError);
});

test('Regression: createdBy wird nicht mehr geführt', () => {
  assert.equal('createdBy' in addTodo([], { title: 'A' })[0], false);
  assert.equal('createdBy' in restoreTodos([{ id: 1, title: 'A', createdBy: 'x' }]).todos[0], false);
});

test('Regression: nach dem Löschen gilt der Suchfilter weiter', () => {
  const todos = removeTodo(make({ title: 'Milch' }, { title: 'Milchreis' }, { title: 'Brot' }), 1);
  assert.deepEqual(filterTodos(todos, { query: 'milch' }).map((todo) => todo.title), ['Milchreis']);
});

test('behält lesbare Einträge und meldet verworfene', () => {
  const { todos, intact } = restoreTodos([null, 7, { id: 1 }, { id: 2, title: 'gut' }]);
  assert.deepEqual(todos.map((todo) => todo.title), ['gut']);
  assert.equal(intact, false);
  assert.equal(restoreTodos([{ id: 1, title: 'A', dueDate: 'bald' }]).intact, false);
});

test('vergibt für doppelte oder fehlende Nummern neue', () => {
  const { todos } = restoreTodos([{ id: 5, title: 'A' }, { id: 5, title: 'B' }, { title: 'C' }]);
  assert.equal(new Set(todos.map((todo) => todo.id)).size, 3);
});

test('vergibt auch innerhalb derselben Millisekunde eindeutige Nummern', () => {
  const todos = addTodo(addTodo([], { title: 'A' }, 100), { title: 'B' }, 100);
  assert.notEqual(todos[0].id, todos[1].id);
});

test('sucht in Titel, Details und Verantwortlichen', () => {
  const todos = make({ title: 'Übergabe' }, { title: 'B', description: 'übergeben' }, { title: 'C', responsible: 'Mira' });
  assert.equal(filterTodos(todos, { query: ' ÜBERG ' }).length, 2);
  assert.equal(filterTodos(todos, { query: 'mira' }).length, 1);
});

test('filtert und zählt nach Status', () => {
  const todos = setComplete(make({ title: 'A' }, { title: 'B' }), 1, true);
  assert.deepEqual(filterTodos(todos, { status: 'open' }).map((todo) => todo.id), [2]);
  assert.deepEqual(filterTodos(todos, { status: 'done' }).map((todo) => todo.id), [1]);
  assert.deepEqual(countTodos(todos), { open: 1, done: 1, all: 2 });
});

test('setzt einen gelöschten Eintrag an seine alte Stelle zurück, aber nie doppelt', () => {
  const todos = make({ title: 'A' }, { title: 'B' }, { title: 'C' });
  const restored = insertTodo(removeTodo(todos, 2), todos[1], 1);
  assert.deepEqual(restored, todos);
  assert.equal(insertTodo(todos, todos[1], 1), todos);
});

test('gruppiert nach Fälligkeit, ohne Termin zuletzt, dringende zuerst', () => {
  const groups = groupByDueDate(make(
    { title: 'ohne' },
    { title: 'spät', dueDate: '2027-01-02' },
    { title: 'früh', dueDate: '2026-12-23', priority: 3 },
    { title: 'früh dringend', dueDate: '2026-12-23', priority: 1 },
  ));
  assert.deepEqual(groups.map((group) => group.dueDate), ['2026-12-23', '2027-01-02', '']);
  assert.deepEqual(groups[0].todos.map((todo) => todo.title), ['früh dringend', 'früh']);
});
