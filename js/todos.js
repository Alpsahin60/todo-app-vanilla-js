import { isIsoDate } from './dates.js';

export const PRIORITY = { high: 1, middle: 2, low: 3 };

const text = (value) => (typeof value === 'string' ? value.trim() : '');

function nextId(todos, now) {
  return Math.max(now, ...todos.map((todo) => todo.id + 1));
}

function cleanFields(fields) {
  const priority = Number(fields.priority);
  return {
    title: text(fields.title),
    // Frühere Versionen legten den Text unter "details" ab.
    description: text(fields.description) || text(fields.details),
    dueDate: isIsoDate(fields.dueDate) ? fields.dueDate : '',
    responsible: text(fields.responsible),
    priority: Object.values(PRIORITY).includes(priority) ? priority : PRIORITY.middle,
  };
}

/**
 * Macht aus gespeicherten Daten eine gültige Liste.
 * `intact` ist false, sobald dabei etwas verworfen werden musste.
 */
export function restoreTodos(value) {
  if (!Array.isArray(value)) return { todos: [], intact: false };

  const todos = [];
  let intact = true;

  for (const entry of value) {
    const fields = entry !== null && typeof entry === 'object' ? cleanFields(entry) : { title: '' };
    if (!fields.title) {
      intact = false;
      continue;
    }
    if (entry.dueDate && !fields.dueDate) intact = false;

    const idUsable = Number.isSafeInteger(entry.id) && !todos.some((todo) => todo.id === entry.id);
    todos.push({
      id: idUsable ? entry.id : nextId(todos, 1),
      ...fields,
      complete: entry.complete === true,
    });
  }
  return { todos, intact };
}

export function addTodo(todos, fields, now = Date.now()) {
  const clean = cleanFields(fields);
  if (!clean.title) throw new TypeError('Eine Aufgabe braucht einen Titel.');
  return [...todos, { id: nextId(todos, now), ...clean, complete: false }];
}

export function editTodo(todos, id, fields) {
  const clean = cleanFields(fields);
  if (!clean.title) throw new TypeError('Eine Aufgabe braucht einen Titel.');
  return todos.map((todo) => (todo.id === id ? { ...todo, ...clean } : todo));
}

export function setComplete(todos, id, complete) {
  return todos.map((todo) => (todo.id === id ? { ...todo, complete } : todo));
}

export function removeTodo(todos, id) {
  return todos.filter((todo) => todo.id !== id);
}

export function insertTodo(todos, todo, index) {
  return todos.some(({ id }) => id === todo.id) ? todos : todos.toSpliced(index, 0, todo);
}

export function filterTodos(todos, { status = 'all', query = '' } = {}) {
  const needle = query.trim().toLocaleLowerCase('de');
  return todos.filter((todo) => {
    if (status === 'open' && todo.complete) return false;
    if (status === 'done' && !todo.complete) return false;
    return [todo.title, todo.description, todo.responsible]
      .some((field) => field.toLocaleLowerCase('de').includes(needle));
  });
}

export function countTodos(todos) {
  const done = todos.filter((todo) => todo.complete).length;
  return { open: todos.length - done, done, all: todos.length };
}

/** Nach Fälligkeit aufsteigend, ohne Termin zuletzt, je Tag nach Priorität. */
export function groupByDueDate(todos) {
  const groups = Map.groupBy(todos, (todo) => todo.dueDate);
  return [...groups]
    .sort(([a], [b]) => (a || '9999-99-99').localeCompare(b || '9999-99-99'))
    .map(([dueDate, items]) => ({
      dueDate,
      todos: items.toSorted((a, b) => a.complete - b.complete || a.priority - b.priority || a.id - b.id),
    }));
}
