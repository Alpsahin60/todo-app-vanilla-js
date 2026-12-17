# Todo App

A todo list in plain JavaScript, HTML and CSS. No framework and no build step. Todos are kept in the browser's localStorage, so they survive a reload.

## Features

- Create, edit and delete todos with title, details, due date, responsible person and priority (low, middle, high)
- Tick todos off as done
- Search by title while typing
- Detail view for each todo
- Dark mode
- Three demo todos on first start

## Run it

Open `index.html` in a browser. Nothing to install.

## How it is built

- `index.html`: markup and the form for new todos
- `style.css`: layout, light and dark theme
- `app.js`: state, rendering and event handlers

The data functions (`createTodoAPI`, `updateTodoAPI`, `deleteTodoAPI`, `fetchTodoById`) are asynchronous and only touch localStorage. They can be replaced by calls to a real API without changing the rest of the code.

The interface is in German.
