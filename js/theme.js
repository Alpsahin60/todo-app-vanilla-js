// Klassisches Skript im <head>: Es läuft vor dem ersten Zeichnen, sonst blitzt
// bei gewählter dunkler Darstellung kurz die helle Seite auf.
(() => {
  const KEY = 'todos-darstellung';
  const root = document.documentElement;

  function read() {
    try {
      const value = localStorage.getItem(KEY);
      return value === 'light' || value === 'dark' ? value : 'system';
    } catch {
      return 'system';
    }
  }

  function apply(value) {
    if (value === 'system') delete root.dataset.theme;
    else root.dataset.theme = value;
  }

  apply(read());

  document.addEventListener('DOMContentLoaded', () => {
    const select = document.getElementById('theme');
    select.value = read();
    select.addEventListener('change', () => {
      apply(select.value);
      try {
        localStorage.setItem(KEY, select.value);
      } catch {
        // Ohne Speicher gilt die Wahl bis zum Neuladen.
      }
    });
  });
})();
