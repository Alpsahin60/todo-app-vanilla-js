import { toIsoDate } from './dates.js';

const inDays = (today, days) => {
  const date = new Date(today);
  date.setDate(date.getDate() + days);
  return toIsoDate(date);
};

export const exampleTodos = (today) => [
  { title: 'Offerte für die neue Website nachfassen', description: 'Zwei Varianten verschickt, Rückmeldung steht aus.', dueDate: inDays(today, -2), responsible: '', priority: 1 },
  { title: 'Rechnungen des Monats ablegen', description: '', dueDate: inDays(today, 0), responsible: '', priority: 2 },
  { title: 'Testgerät für die Abnahme vorbereiten', description: 'Update einspielen, Testkonto anlegen, Akku laden.', dueDate: inDays(today, 0), responsible: 'Mira', priority: 1 },
  { title: 'Backup-Wiederherstellung proben', description: '', dueDate: inDays(today, 5), responsible: 'Jonas', priority: 2 },
  { title: 'Alte Zugänge aufräumen', description: '', dueDate: '', responsible: '', priority: 3 },
];
