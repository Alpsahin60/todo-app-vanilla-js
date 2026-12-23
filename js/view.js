import { dateParts, daysUntil, describeDistance } from './dates.js';
import { PRIORITY } from './todos.js';

export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [name, value] of Object.entries(props)) {
    if (value === undefined || value === false) continue;
    if (name === 'text') node.textContent = value;
    else node.setAttribute(name, value === true ? '' : value);
  }
  node.append(...children);
  return node;
}

function actionButton(action, label, todo) {
  return el('button', {
    type: 'button',
    class: 'row-action',
    'data-action': action,
    'aria-label': `${label}: ${todo.title}`,
    text: label,
  });
}

export function renderTodo(todo) {
  const checkboxId = `done-${todo.id}`;
  const checkbox = el('input', { type: 'checkbox', id: checkboxId });
  checkbox.checked = todo.complete;

  const body = el('div', { class: 'todo-body' },
    el('label', { class: 'todo-title', for: checkboxId, text: todo.title }));

  if (todo.description) body.append(el('p', { class: 'todo-description', text: todo.description }));

  const meta = [];
  if (todo.priority === PRIORITY.high) meta.push(el('span', { class: 'priority-high', text: 'Priorität hoch' }));
  if (todo.priority === PRIORITY.low) meta.push(el('span', { text: 'Priorität niedrig' }));
  if (todo.responsible) meta.push(el('span', { text: `Verantwortlich: ${todo.responsible}` }));
  if (meta.length > 0) body.append(el('p', { class: 'todo-meta' }, ...meta));

  return el('li', { class: todo.complete ? 'todo is-done' : 'todo', 'data-id': todo.id },
    checkbox,
    body,
    el('div', { class: 'todo-actions' },
      actionButton('edit', 'Bearbeiten', todo),
      actionButton('delete', 'Löschen', todo)));
}

function renderDay(dueDate, today, overdue) {
  if (!dueDate) return el('h2', { class: 'day day-none', text: 'Ohne Termin' });

  const parts = dateParts(dueDate, today);
  const distance = overdue || daysUntil(dueDate, today) >= 0 ? describeDistance(dueDate, today) : '';
  return el('h2', { class: overdue ? 'day is-overdue' : 'day' },
    el('span', { class: 'visually-hidden', text: `${parts.full}${distance && `, ${distance}`}` }),
    el('span', { class: 'day-number', 'aria-hidden': 'true', text: parts.day }),
    el('span', { class: 'day-name', 'aria-hidden': 'true', text: parts.weekday }),
    el('span', { class: 'day-name', 'aria-hidden': 'true', text: parts.month }),
    el('span', { class: 'day-distance', 'aria-hidden': 'true', text: distance }));
}

export function renderGroups(groups, today) {
  return groups.map(({ dueDate, todos }) => {
    const overdue = dueDate !== '' && dueDate < today && todos.some((todo) => !todo.complete);
    return el('section', { class: dueDate === today ? 'group is-today' : 'group' },
      renderDay(dueDate, today, overdue),
      el('ul', { class: 'todos' }, ...todos.map(renderTodo)));
  });
}

export function renderEmpty({ total, status, query }) {
  if (query.trim()) {
    return el('div', { class: 'empty' },
      el('p', { text: `Nichts gefunden für «${query.trim()}».` }),
      el('button', { type: 'button', class: 'button button-quiet', 'data-action': 'clear-search', text: 'Suche leeren' }));
  }
  if (total === 0) {
    return el('div', { class: 'empty' },
      el('p', { text: 'Noch keine Aufgaben. Leg die erste an oder sieh dir die Liste mit Beispielen an.' }),
      el('div', { class: 'actions' },
        el('button', { type: 'button', class: 'button button-dark', 'data-action': 'new', text: 'Neue Aufgabe' }),
        el('button', { type: 'button', class: 'button button-quiet', 'data-action': 'examples', text: 'Beispiele laden' })));
  }
  return el('div', { class: 'empty' },
    el('p', { text: status === 'done' ? 'Noch nichts erledigt.' : 'Alles erledigt.' }));
}
