/* Local top-10 leaderboard. Falls back to memory when storage is blocked. */
(function () {
  'use strict';
  const KEY = 'lastCallTap.scores.v1';
  const MAX = 10;
  const memory = {};

  function get(key) {
    try { const v = localStorage.getItem(key); return v === null ? memory[key] ?? null : v; }
    catch (e) { return memory[key] ?? null; }
  }
  function set(key, value) {
    memory[key] = value;
    try { localStorage.setItem(key, value); } catch (e) { /* private mode */ }
  }

  function list() {
    let rows;
    try { rows = JSON.parse(get(KEY)); } catch (e) { rows = null; }
    if (!Array.isArray(rows)) return [];
    return rows
      .filter(r => r && typeof r.name === 'string' && Number.isFinite(r.score))
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX);
  }

  function qualifies(score) {
    const rows = list();
    return score > 0 && (rows.length < MAX || score > rows[MAX - 1].score);
  }

  /* Returns the zero-based rank of the new entry. */
  function add(name, score) {
    const rows = list();
    let rank = rows.findIndex(r => score > r.score);
    if (rank < 0) rank = rows.length;
    rows.splice(rank, 0, { name: name.trim().slice(0, 12), score });
    set(KEY, JSON.stringify(rows.slice(0, MAX)));
    return rank;
  }

  function render(ol, highlight) {
    const rows = list();
    ol.textContent = '';
    if (!rows.length) {
      const li = document.createElement('li');
      li.className = 'empty';
      li.textContent = 'No scores yet. The first one is yours.';
      ol.append(li);
      return;
    }
    rows.forEach((r, i) => {
      const li = document.createElement('li');
      if (i === highlight) li.className = 'me';
      for (const text of [i + 1, r.name, r.score.toLocaleString()]) {
        const s = document.createElement('span');
        s.textContent = text;
        li.append(s);
      }
      ol.append(li);
    });
  }

  window.LCBoard = { list, qualifies, add, render, get, set };
})();
