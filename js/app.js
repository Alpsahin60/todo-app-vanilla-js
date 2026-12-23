import { toIsoDate } from './dates.js';
import { exampleTodos } from './examples.js';
import { createStore } from './storage.js';
import { createToast } from './toast.js';
import {
  addTodo, countTodos, editTodo, filterTodos, groupByDueDate, insertTodo, removeTodo, setComplete,
} from './todos.js';
import { el, renderEmpty, renderGroups } from './view.js';

const $ = (id) => document.getElementById(id);

const list = $('todo-list');
const notice = $('notice');
const search = $('search');
const filter = $('filter');
const editor = $('editor');
const form = $('editor-form');
const titleError = $('title-error');

const store = createStore(() => window.localStorage);
const toast = createToast($('toast'));

let todos = [];
let status = 'open';
let editingId = null;

function render() {
  const today = toIsoDate(new Date());
  const visible = filterTodos(todos, { status, query: search.value });

  list.replaceChildren(...(visible.length > 0
    ? renderGroups(groupByDueDate(visible), today)
    : [renderEmpty({ total: todos.length, status, query: search.value })]));

  for (const [name, count] of Object.entries(countTodos(todos))) {
    filter.querySelector(`[data-count="${name}"]`).textContent = count;
  }
}

function showNotice(message, raw) {
  notice.replaceChildren(el('p', { text: message }));
  if (raw !== undefined) {
    const button = el('button', { type: 'button', class: 'button button-quiet', text: 'Originaldaten herunterladen' });
    button.addEventListener('click', () => {
      const url = URL.createObjectURL(new Blob([raw], { type: 'text/plain' }));
      el('a', { href: url, download: 'aufgaben-originaldaten.txt' }).click();
      URL.revokeObjectURL(url);
    });
    notice.append(button);
  }
  notice.hidden = false;
}

const PROBLEMS = {
  unreadable: 'Die gespeicherten Aufgaben waren nicht lesbar. Die Originaldaten sind gesichert, die Liste beginnt leer.',
  damaged: 'Ein Teil der gespeicherten Aufgaben war nicht lesbar. Alles Lesbare ist unten aufgeführt, die Originaldaten sind gesichert.',
  locked: 'Die gespeicherten Aufgaben sind beschädigt und liessen sich nicht sichern, weil der Speicher voll ist. Neue Änderungen werden nicht gespeichert, damit nichts überschrieben wird. Lade die Originaldaten herunter und lösche danach die Websitedaten.',
  unavailable: 'Der Browser gibt den Speicher für diese Seite nicht frei. Du kannst arbeiten, aber beim Schliessen gehen die Aufgaben verloren.',
};

function load() {
  const result = store.load();
  todos = result.todos;
  if (result.problem) {
    const nothingLeft = result.problem === 'damaged' && todos.length === 0;
    showNotice(PROBLEMS[nothingLeft ? 'unreadable' : result.problem], result.raw);
  }
  render();
}

function commit(next) {
  todos = next;
  if (!store.save(todos) && notice.hidden) {
    showNotice('Die letzte Änderung liess sich nicht speichern. Vermutlich ist der Speicher des Browsers voll.');
  }
  render();
}

/** Nach dem Neuzeichnen ist das bediente Element weg; der Fokus geht an die gleiche Stelle der Liste. */
function focusRow(index, selector) {
  const rows = list.querySelectorAll('.todo');
  const row = rows[Math.min(index, rows.length - 1)];
  (row?.querySelector(selector) ?? $('new-todo')).focus();
}

const rowIndex = (row) => [...list.querySelectorAll('.todo')].indexOf(row);

function rowOf(id) {
  return list.querySelector(`[data-id="${id}"]`);
}

function toggle(row, complete) {
  const id = Number(row.dataset.id);
  const index = rowIndex(row);
  const { title } = todos.find((todo) => todo.id === id);

  commit(setComplete(todos, id, complete));
  const moved = rowOf(id);
  if (moved) moved.querySelector('input').focus();
  else focusRow(index, 'input');

  toast.show(complete ? `Erledigt: ${title}` : `Wieder offen: ${title}`, () => {
    commit(setComplete(todos, id, !complete));
    rowOf(id)?.querySelector('input').focus();
  });
}

function remove(row) {
  const id = Number(row.dataset.id);
  const index = rowIndex(row);
  const position = todos.findIndex((todo) => todo.id === id);
  const todo = todos[position];

  commit(removeTodo(todos, id));
  focusRow(index, '[data-action="delete"]');
  toast.show(`Gelöscht: ${todo.title}`, () => {
    commit(insertTodo(todos, todo, position));
    rowOf(id)?.querySelector('input').focus();
  });
}

function setTitleError(visible) {
  titleError.hidden = !visible;
  form.elements.title.setAttribute('aria-invalid', visible);
}

function openEditor(id = null) {
  const todo = todos.find((item) => item.id === id);
  editingId = id;
  form.reset();
  setTitleError(false);
  if (todo) {
    for (const name of ['title', 'description', 'dueDate', 'priority', 'responsible']) {
      form.elements[name].value = todo[name];
    }
  }
  $('editor-heading').textContent = todo ? 'Aufgabe bearbeiten' : 'Neue Aufgabe';
  editor.showModal();
  form.elements.title.focus();
}

function saveEditor() {
  const fields = Object.fromEntries(new FormData(form));
  if (!fields.title.trim()) {
    setTitleError(true);
    form.elements.title.focus();
    return;
  }

  // Die Aufgabe kann inzwischen in einem anderen Tab gelöscht worden sein.
  // Dann wird sie neu angelegt, statt die Eingabe still zu verlieren.
  const exists = todos.some((todo) => todo.id === editingId);
  commit(exists ? editTodo(todos, editingId, fields) : addTodo(todos, fields));
  const id = exists ? editingId : todos.at(-1).id;

  if (!rowOf(id)) {
    search.value = '';
    if (!exists) setStatus('open');
    render();
  }
  editor.close();
  rowOf(id)?.querySelector('[data-action="edit"]').focus();
  toast.show(exists ? 'Änderungen gespeichert' : 'Aufgabe gespeichert');
}

function setStatus(value) {
  status = value;
  filter.querySelector(`[value="${value}"]`).checked = true;
}

const actions = {
  new: () => openEditor(),
  edit: (row) => openEditor(Number(row.dataset.id)),
  delete: remove,
  examples() {
    commit(exampleTodos(new Date()).reduce((all, fields) => addTodo(all, fields), todos));
    focusRow(0, 'input');
  },
  'clear-search'() {
    search.value = '';
    render();
    search.focus();
  },
};

list.addEventListener('click', (event) => {
  const button = event.target.closest('[data-action]');
  if (button) actions[button.dataset.action](button.closest('.todo'));
});

list.addEventListener('change', (event) => toggle(event.target.closest('.todo'), event.target.checked));

filter.addEventListener('change', (event) => {
  status = event.target.value;
  render();
});

search.addEventListener('input', render);
$('new-todo').addEventListener('click', () => openEditor());
$('editor-cancel').addEventListener('click', () => editor.close());
form.elements.title.addEventListener('input', () => setTitleError(false));

form.addEventListener('submit', (event) => {
  event.preventDefault();
  saveEditor();
});

document.addEventListener('keydown', (event) => {
  if (editor.open) return;
  // event.code statt event.key: Auf dem Mac ergibt Option+N ein Tilde-Zeichen.
  if (event.altKey && !event.ctrlKey && event.code === 'KeyN') {
    event.preventDefault();
    openEditor();
  }
  const typing = event.target.matches('input[type="search"]');
  if ((event.ctrlKey || event.metaKey) && !event.shiftKey && event.key === 'z' && !typing && toast.undo()) {
    event.preventDefault();
  }
});

// Änderungen aus einem zweiten Tab übernehmen, sonst überschreibt der zuletzt gespeicherte den anderen.
window.addEventListener('storage', (event) => {
  if (event.key === store.key || event.key === null) load();
});

// Eine über Nacht offene Seite soll morgens das richtige "Heute" zeigen.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !list.contains(document.activeElement)) render();
});

load();
