import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { renderGroups, renderTodo } from '../js/view.js';

// Nur so viel DOM, wie js/view.js zum Aufbauen von Elementen benutzt.
class FakeElement {
  constructor(tag) {
    this.tagName = tag.toUpperCase();
    this.attributes = {};
    this.children = [];
    this.textContent = '';
  }
  setAttribute(name, value) { this.attributes[name] = String(value); }
  append(...nodes) { this.children.push(...nodes); }
  *descendants() {
    for (const child of this.children) {
      yield child;
      yield* child.descendants();
    }
  }
  find(test) { return [...this.descendants()].find(test); }
}

globalThis.document = { createElement: (tag) => new FakeElement(tag) };

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const html = read('index.html');
const todo = { id: 7, title: '<b>Titel</b>', description: '', dueDate: '', responsible: '', priority: 2, complete: false };

test('Regression: Bearbeiten und Löschen sind Buttons mit eindeutigem Namen', () => {
  const row = renderTodo(todo);
  for (const [action, label] of [['edit', 'Bearbeiten'], ['delete', 'Löschen']]) {
    const button = row.find((node) => node.attributes['data-action'] === action);
    assert.equal(button.tagName, 'BUTTON');
    assert.equal(button.attributes['aria-label'], `${label}: <b>Titel</b>`);
  }
});

test('Regression: jede Checkbox und jedes Feld hat eine Beschriftung', () => {
  const row = renderTodo(todo);
  const checkbox = row.find((node) => node.tagName === 'INPUT');
  assert.ok(row.find((node) => node.tagName === 'LABEL' && node.attributes.for === checkbox.attributes.id));

  const fields = [...html.matchAll(/<(?:input|select|textarea)\b[^>]*?\bid="([^"]+)"/g)].map((match) => match[1]);
  assert.equal(fields.length, 7);
  for (const id of fields) assert.match(html, new RegExp(`<label for="${id}"`), id);
});

test('Regression: das Formular ist beim Start geschlossen', () => {
  const [dialog] = html.match(/<dialog\b[^>]*>/);
  assert.doesNotMatch(dialog, /\sopen\b/);
  assert.ok(html.indexOf('<form') > html.indexOf('<dialog'));
  // Ein eigenes display auf dem Dialog würde ihn trotz fehlendem "open" zeigen.
  assert.doesNotMatch(read('style.css').match(/^dialog \{[^}]*\}/m)[0], /display/);
});

test('kennzeichnet nur offene vergangene Tage als überfällig', () => {
  const day = (complete) => renderGroups([{ dueDate: '2026-12-20', todos: [{ ...todo, complete }] }], '2026-12-23')[0]
    .find((node) => node.tagName === 'H2').attributes.class;
  assert.equal(day(false), 'day is-overdue');
  assert.equal(day(true), 'day');
});

test('strenge Content-Security-Policy, kein HTML aus Nutzertext', () => {
  const csp = html.match(/Content-Security-Policy" content="([^"]+)"/)[1];
  assert.match(csp, /default-src 'none'/);
  assert.doesNotMatch(csp, /unsafe|https?:|\*/);
  assert.doesNotMatch(html, /\sstyle=|\son\w+=|<style/);
  for (const file of readdirSync(new URL('../js/', import.meta.url))) {
    assert.doesNotMatch(read(`js/${file}`), /innerHTML|outerHTML|insertAdjacentHTML|document\.write/, file);
  }
});
