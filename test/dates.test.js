import assert from 'node:assert/strict';
import { test } from 'node:test';
import { dateParts, daysUntil, describeDistance, isIsoDate, toIsoDate } from '../js/dates.js';

test('erkennt nur echte Kalendertage', () => {
  assert.equal(isIsoDate('2028-02-29'), true);
  for (const value of ['2026-02-29', '2026-13-01', '23.12.2026', '', null, 20261223]) {
    assert.equal(isIsoDate(value), false, String(value));
  }
});

test('nimmt den Kalendertag der lokalen Zeit', () => {
  assert.equal(toIsoDate(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
});

test('zählt Tage über Zeitumstellung und Jahreswechsel hinweg', () => {
  assert.equal(daysUntil('2026-03-30', '2026-03-28'), 2);
  assert.equal(daysUntil('2027-01-01', '2026-12-31'), 1);
});

test('beschreibt den Abstand zu heute', () => {
  const today = '2026-12-23';
  assert.equal(describeDistance('2026-12-23', today), 'Heute');
  assert.equal(describeDistance('2026-12-24', today), 'Morgen');
  assert.equal(describeDistance('2026-12-28', today), 'In 5 Tagen');
  assert.equal(describeDistance('2026-12-22', today), '1 Tag überfällig');
  assert.equal(describeDistance('2026-12-20', today), '3 Tage überfällig');
});

test('nennt das Jahr nur, wenn es nicht das laufende ist', () => {
  assert.equal(dateParts('2026-12-31', '2026-12-23').month, 'Dezember');
  assert.equal(dateParts('2027-01-04', '2026-12-23').month, 'Januar 2027');
});
