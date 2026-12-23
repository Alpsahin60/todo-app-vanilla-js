import { restoreTodos } from './todos.js';

const KEY = 'todos';

/**
 * `getStorage` ist eine Funktion, weil schon der Zugriff auf window.localStorage
 * einen Fehler wirft, wenn der Browser Websitedaten sperrt.
 */
export function createStore(getStorage) {
  // Solange ein beschädigter Rohwert nicht gesichert ist, darf ihn nichts überschreiben.
  let locked = false;

  function save(todos) {
    if (locked) return false;
    try {
      getStorage().setItem(KEY, JSON.stringify(todos));
      return true;
    } catch {
      return false;
    }
  }

  function parse(raw) {
    try {
      return restoreTodos(JSON.parse(raw));
    } catch {
      return { todos: [], intact: false };
    }
  }

  function load(now = new Date()) {
    locked = false;
    let raw;
    try {
      raw = getStorage().getItem(KEY);
    } catch {
      return { todos: [], problem: 'unavailable' };
    }
    if (raw === null) return { todos: [], problem: null };

    const { todos, intact } = parse(raw);
    if (intact) return { todos, problem: null };

    try {
      getStorage().setItem(`${KEY}-sicherung-${now.toISOString()}`, raw);
    } catch {
      locked = true;
      return { todos, problem: 'locked', raw };
    }
    save(todos);
    return { todos, problem: 'damaged', raw };
  }

  return { load, save, key: KEY };
}
