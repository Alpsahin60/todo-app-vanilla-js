# Todo App

A todo list that answers one question first: what is due next? Tasks are grouped by due date like the pages of a desk calendar, with overdue days in red. It runs entirely in the browser, needs no account and has no dependencies. The interface is in German.

![Task list grouped by due date, with one overdue day](docs/screenshot.png)

## What it does

- Create, edit, complete and delete tasks with title, details, due date, priority and responsible person
- Undo after completing or deleting, by button or `Ctrl+Z`
- Filter by open, done or all, and search across title, details and responsible person
- Full keyboard operation; `Alt+N` opens a new task
- Light and dark appearance, following the system or set by hand
- Keeps two open tabs in sync

## Run it

The app uses ES modules, which browsers only load over HTTP. Any static server works:

```sh
python3 -m http.server 8000
```

Then open <http://localhost:8000>. On GitHub Pages it runs as it is; there is no build step.

## How it is built

| File | Role |
| --- | --- |
| `js/todos.js` | List operations: add, edit, filter, group, clean up stored data |
| `js/dates.js` | Calendar-day arithmetic and German date labels |
| `js/storage.js` | Reading and writing `localStorage`, including damaged data |
| `js/view.js` | Builds DOM elements from data |
| `js/toast.js` | Short message with undo |
| `js/theme.js` | Appearance, applied before the first paint |
| `js/examples.js` | Sample tasks for the empty list |
| `js/app.js` | Connects state, view and events |

`todos.js` and `dates.js` are pure functions without DOM access.

**Stored data is not trusted.** Every entry is checked when it is read. If something is unusable, the original value is copied to a separate key first, the readable tasks are kept, and the page offers the original as a download. If that copy fails, the app stops writing instead of overwriting the only version.

**User text never becomes HTML.** All text goes through `textContent`, and the Content Security Policy allows only files from the same origin, without inline scripts or styles.

Tasks stay in one browser on one device. There is no sync and no server.

## Tests

```sh
npm test
```

Uses the test runner built into Node.js 22 or later. Nothing to install.

## Browser support

Current versions of Chrome, Edge, Firefox and Safari (2024 or later; the CSS uses `light-dark()` and the code `Map.groupBy`).

## License

[MIT](LICENSE). The font Libre Franklin is under the [SIL Open Font License](fonts/OFL.txt).
