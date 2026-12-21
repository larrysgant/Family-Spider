// Family Spider: game rules only (no drawing). Works in the browser and in Node for tests.
(function (root) {
  'use strict';

  // Small seeded random generator, so a deal can be replayed from its seed
  // (the daily challenge will use the date as the seed).
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function newGame(suits, seed) {
    suits = suits === 2 ? 2 : 1;
    if (seed == null) seed = Math.floor(Math.random() * 4294967296);
    const rand = rng(seed);
    const cards = [];
    let id = 0;
    // 8 sets of Ace to King. One suit: all spades. Two suits: 4 spades, 4 hearts.
    for (let d = 0; d < 8; d++) {
      const s = suits === 1 ? 'S' : d % 2 ? 'H' : 'S';
      for (let r = 1; r <= 13; r++) cards.push({ id: id++, s, r, up: false });
    }
    for (let i = cards.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    const cols = [];
    for (let c = 0; c < 10; c++) {
      const n = c < 4 ? 6 : 5;
      const col = cards.splice(0, n);
      col[n - 1].up = true;
      cols.push(col);
    }
    return { suits, seed, cols, stock: cards, done: [], moves: 0, score: 500, time: 0, won: false, history: [] };
  }

  // Index where the movable run at the bottom of a column starts.
  function runStart(col) {
    let i = col.length - 1;
    if (i < 0) return -1;
    while (i > 0 && col[i - 1].up && col[i - 1].s === col[i].s && col[i - 1].r === col[i].r + 1) i--;
    return i;
  }

  function canPick(g, c, i) {
    const col = g.cols[c];
    return !!col && i >= 0 && i < col.length && col[i].up && i >= runStart(col);
  }

  function canDrop(g, c, i, t) {
    if (t === c || t < 0 || t > 9) return false;
    const to = g.cols[t];
    return !to.length || to[to.length - 1].r === g.cols[c][i].r + 1;
  }

  function save(g) {
    if (g.noHistory) return;
    g.history.push(JSON.stringify({ cols: g.cols, stock: g.stock, done: g.done, moves: g.moves, score: g.score }));
    if (g.history.length > 1000) g.history.shift();
  }

  function flip(col) {
    const top = col[col.length - 1];
    if (top && !top.up) { top.up = true; return true; }
    return false;
  }

  // Clear a finished King-to-Ace run of one suit off the bottom of column t.
  function collect(g, t) {
    const col = g.cols[t];
    if (col.length < 13 || col[col.length - 1].r !== 1) return null;
    const s = runStart(col);
    if (col.length - s < 13 || col[col.length - 13].r !== 13) return null;
    const run = col.splice(col.length - 13);
    g.done.push(run[0].s);
    g.score += 100;
    flip(col);
    if (g.done.length === 8) g.won = true;
    return run;
  }

  function move(g, c, i, t) {
    if (g.won || !canPick(g, c, i) || !canDrop(g, c, i, t)) return null;
    save(g);
    const seq = g.cols[c].splice(i);
    g.cols[t].push(...seq);
    const flipped = flip(g.cols[c]);
    g.moves++;
    g.score--;
    const run = collect(g, t);
    return { type: 'move', from: c, to: t, flipped, runs: run ? [run] : [], cleared: g.cols[c].length === 0, won: g.won };
  }

  function canDeal(g) {
    return !g.won && g.stock.length > 0 && g.cols.every((col) => col.length > 0);
  }

  function deal(g) {
    if (!canDeal(g)) return null;
    save(g);
    const dealt = [];
    for (let c = 0; c < 10; c++) {
      const k = g.stock.pop();
      k.up = true;
      g.cols[c].push(k);
      dealt.push(k.id);
    }
    const runs = [];
    for (let c = 0; c < 10; c++) {
      const run = collect(g, c);
      if (run) runs.push(run);
    }
    g.moves++;
    g.score--;
    return { type: 'deal', dealt, runs, won: g.won };
  }

  function undo(g) {
    if (!g.history.length) return false;
    const h = JSON.parse(g.history.pop());
    Object.assign(g, h);
    g.won = g.done.length === 8;
    return true;
  }

  // A move that actually changes something worth doing.
  function useful(g, c, i, t) {
    const col = g.cols[c];
    const to = g.cols[t];
    if (!to.length) return i > 0; // moving a whole column into an empty one does nothing
    const above = col[i - 1];
    const sitsOnParent = above && above.up && above.r === col[i].r + 1;
    if (!sitsOnParent) return true; // reveals a card or frees a column
    // Moving off a mixed-suit parent onto a same-suit one builds a longer run.
    return above.s !== col[i].s && to[to.length - 1].s === col[i].s;
  }

  function moves(g) {
    const list = [];
    for (let c = 0; c < 10; c++) {
      const col = g.cols[c];
      for (let i = Math.max(runStart(col), 0); i < col.length; i++) {
        for (let t = 0; t < 10; t++) {
          if (canDrop(g, c, i, t) && useful(g, c, i, t)) list.push({ c, i, t });
        }
      }
    }
    return list;
  }

  // Useful moves, best first: finishing a run, uncovering a card or emptying a column,
  // and building on the same suit rank highest; moves into an empty column rank lowest.
  function hints(g) {
    return moves(g).map((m) => {
      const col = g.cols[m.c], to = g.cols[m.t], card = col[m.i], above = col[m.i - 1];
      let s = 0;
      if (!to.length) s = 1;
      else {
        const same = to[to.length - 1].s === card.s;
        if (same) s += 3;
        if (!above || !above.up) s += 4; // uncovers a card or empties the column
        if (same && runLen(to) + col.length - m.i >= 13) s += 10; // finishes a run
        s += (col.length - m.i) * 0.01;
      }
      return { c: m.c, i: m.i, t: m.t, score: s };
    }).sort((a, b) => b.score - a.score);
  }
  function runLen(col) { return col.length ? col.length - runStart(col) : 0; }

  // The game is "basically won" when the stock is empty and every card faces up.
  function readyToFinish(g) {
    return !g.won && g.stock.length === 0 && g.cols.every((col) => col.every((k) => k.up));
  }

  // Search for a guaranteed winning line from here. Returns a list of moves, or null.
  function solve(g, limit) {
    limit = limit || 30000;
    const key = (s) => s.cols.map((col) => col.map((k) => k.s + k.r).join(',')).sort().join('|');
    const clone = (s) => ({ suits: s.suits, cols: s.cols.map((col) => col.map((k) => ({ ...k }))), stock: [], done: s.done.slice(), moves: 0, score: 0, won: s.won, history: [], noHistory: true });
    const options = (s) => {
      const good = hints(s);
      const rest = [];
      for (let c = 0; c < 10; c++) {
        const col = s.cols[c];
        for (let i = Math.max(runStart(col), 0); i < col.length; i++)
          for (let t = 0; t < 10; t++)
            if (canDrop(s, c, i, t) && !(i === 0 && !s.cols[t].length) &&
                !good.some((m) => m.c === c && m.i === i && m.t === t)) rest.push({ c, i, t });
      }
      return good.concat(rest);
    };
    // Depth-first search with an explicit stack, so long endgames can't overflow.
    const start = clone(g);
    const seen = new Set([key(start)]);
    const stack = [{ s: start, opts: options(start), n: 0, m: null }];
    let nodes = 0;
    while (stack.length) {
      const top = stack[stack.length - 1];
      if (top.s.won) return stack.slice(1).map((f) => f.m);
      if (top.n >= top.opts.length || stack.length > 400) { stack.pop(); continue; }
      const m = top.opts[top.n++];
      const n = clone(top.s);
      move(n, m.c, m.i, m.t);
      const k = key(n);
      if (seen.has(k)) continue;
      seen.add(k);
      if (++nodes > limit) return null;
      stack.push({ s: n, opts: n.won ? [] : options(n), n: 0, m: { c: m.c, i: m.i, t: m.t } });
    }
    return null;
  }

  function stuck(g) {
    return !g.won && !canDeal(g) && g.stock.length === 0 && moves(g).length === 0;
  }

  // Where a tapped card should go: same suit first, then any matching card, then an empty column.
  function bestTarget(g, c, i) {
    if (!canPick(g, c, i)) return -1;
    let best = -1, bestScore = 0;
    for (let k = 1; k < 10; k++) {
      const t = (c + k) % 10;
      if (!canDrop(g, c, i, t)) continue;
      const to = g.cols[t];
      let s;
      if (!to.length) s = i > 0 ? 1 : 0;
      else s = to[to.length - 1].s === g.cols[c][i].s ? 3 : 2;
      if (s > bestScore) { best = t; bestScore = s; }
    }
    return best;
  }

  const api = { rng, newGame, runStart, canPick, canDrop, move, canDeal, deal, undo, moves, hints, readyToFinish, solve, stuck, bestTarget };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Spider = api;
})(typeof self !== 'undefined' ? self : this);
