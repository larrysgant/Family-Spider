// Family Spider: drawing the table and handling taps, drags and buttons.
{
  const S = window.Spider;
  const KEY = 'familySpider.game.v1';
  const STATS = 'familySpider.stats.v1';
  const RANK = ['', 'A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
  const SUIT = { S: '\u2660', H: '\u2665' };
  const $ = (id) => document.getElementById(id);
  const board = $('board'), stockBtn = $('stock'), undoBtn = $('undoBtn'), hintBtn = $('hintBtn');
  const newDlg = $('newDlg'), winDlg = $('winDlg'), stuckDlg = $('stuckDlg'), toastEl = $('toast');

  const els = new Map(); // card id -> element
  const pos = new Map(); // card id -> [x, y]
  let g = null, lay = null, drag = null, toastTimer = 0, auto = null, autoTimer = 0, failedKey = '', holdAuto = false, hint = null, verseIdx = Math.floor(Math.random() * 1000);

  // ---------- saving ----------
  function load() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY));
      if (s && Array.isArray(s.cols) && s.cols.length === 10) return s;
    } catch (e) {}
    return null;
  }
  function persist() {
    try { localStorage.setItem(KEY, JSON.stringify(g)); } catch (e) {}
  }
  function readStats() {
    try { return JSON.parse(localStorage.getItem(STATS)) || {}; } catch (e) { return {}; }
  }
  function recordWin() {
    const all = readStats();
    const s = all[g.suits] || { won: 0, best: 0, fastest: 0 };
    s.won++;
    s.best = Math.max(s.best, g.score);
    s.fastest = s.fastest ? Math.min(s.fastest, g.time) : g.time;
    all[g.suits] = s;
    try { localStorage.setItem(STATS, JSON.stringify(all)); } catch (e) {}
    return s;
  }

  // ---------- layout ----------
  function layout() {
    const W = board.clientWidth, H = board.clientHeight;
    const gap = Math.max(3, W * 0.01);
    let cw = (W - gap * 11) / 10;
    cw = Math.min(cw, 112, (H * 0.36) / 1.42);
    const ch = cw * 1.42;
    const x0 = (W - (cw * 10 + gap * 9)) / 2;
    board.style.setProperty('--cw', cw + 'px');
    board.style.setProperty('--ch', ch + 'px');
    board.classList.toggle('small', cw < 72);
    return { W, H, gap, cw, ch, x0, top: gap + 4, x: (c) => x0 + c * (cw + gap) };
  }

  function colSteps(col) {
    let fd = lay.ch * 0.11, fu = lay.ch * 0.3, total = 0;
    for (let i = 0; i < col.length - 1; i++) total += col[i].up ? fu : fd;
    const room = lay.H - lay.top - lay.ch - 6;
    if (total > room && total > 0) { const f = room / total; fd *= f; fu *= f; }
    return [fd, fu];
  }

  // Card faces. Spades use the family's painted Bible-character cards (art/S<rank>.webp).
  // Hearts keep the drawn faces until their painted set is made.
  const SPADE_NAMES = { 1: 'Moses', 2: 'Noah', 3: 'Joseph', 4: 'Jonah', 5: 'Ruth', 6: 'Deborah', 7: 'Gideon',
    8: 'Joshua', 9: 'Daniel', 10: 'Elijah', 11: 'Samson', 12: 'Queen Esther', 13: 'King David' };
  const DRAWN = { 11: 'jack', 12: 'queen', 13: 'king' };
  function face(k) {
    const ix = '<span class="ix">' + RANK[k.r] + '<i>' + SUIT[k.s] + '</i></span>';
    if (k.s === 'S') {
      return '<img class="photo" src="art/S' + k.r + '.webp" alt="" draggable="false">' + ix.replace('"ix"', '"ix chip"');
    }
    const use = (id, cls) => '<svg class="' + cls + '"><use href="#' + id + '"/></svg>';
    let art;
    if (DRAWN[k.r]) art = use(DRAWN[k.r], 'art person');
    else if (k.r === 1) art = use('ace', 'art') + '<span class="pip ace">' + SUIT[k.s] + '</span>';
    else art = use('enso', 'art') + '<span class="pip">' + SUIT[k.s] + '</span>';
    return use('frame', 'frame') + ix + art;
  }
  function cardLabel(k) {
    if (!k.up) return 'face-down card';
    const base = RANK[k.r] + ' of ' + (k.s === 'S' ? 'spades' : 'hearts');
    return k.s === 'S' ? base + ', ' + SPADE_NAMES[k.r] : base;
  }

  function offsetOf(node) {
    const b = board.getBoundingClientRect(), r = node.getBoundingClientRect();
    return [r.left - b.left + r.width / 2 - lay.cw / 2, r.top - b.top + r.height / 2 - lay.ch / 2];
  }

  function render() {
    lay = layout();
    const from = offsetOf(stockBtn);
    const seen = new Set();
    let fresh = 0;

    // empty-column outlines
    for (let c = 0; c < 10; c++) {
      let slot = board.querySelector('.slot[data-c="' + c + '"]');
      if (!slot) { slot = document.createElement('div'); slot.className = 'slot'; slot.dataset.c = c; board.prepend(slot); }
      slot.className = 'slot';
      slot.style.transform = 'translate(' + lay.x(c) + 'px,' + lay.top + 'px)';
    }

    g.cols.forEach((col, c) => {
      const [fd, fu] = colSteps(col);
      let y = lay.top;
      col.forEach((k, i) => {
        seen.add(k.id);
        let el = els.get(k.id);
        const x = lay.x(c);
        if (!el) {
          el = document.createElement('div');
          el.style.transition = 'none';
          el.style.transform = 'translate(' + from[0] + 'px,' + from[1] + 'px)';
          board.appendChild(el);
          els.set(k.id, el);
          el.dataset.fresh = fresh++;
        }
        const cls = 'card ' + k.s + (k.up ? '' : ' down');
        if (el.dataset.cls !== cls) { el.dataset.cls = cls; el.innerHTML = k.up ? face(k) : ''; }
        el.className = cls;
        el.dataset.c = c;
        el.dataset.i = i;
        el.style.zIndex = i + 1;
        el.setAttribute('aria-label', cardLabel(k));
        pos.set(k.id, [x, y]);
        y += k.up ? fu : fd;
      });
    });

    // cards that left the table (a finished run) fly to the run tray
    const tray = offsetOf($('runs'));
    for (const [id, el] of els) {
      if (seen.has(id)) continue;
      els.delete(id);
      pos.delete(id);
      el.style.zIndex = 900;
      el.style.pointerEvents = 'none';
      el.style.transform = 'translate(' + tray[0] + 'px,' + tray[1] + 'px) scale(.4)';
      el.style.opacity = '0';
      el.style.transition = 'transform .45s ease-in, opacity .45s ease-in';
      setTimeout(() => el.remove(), 480);
    }

    void board.offsetWidth; // let new cards start at the stock before moving
    for (const [id, el] of els) {
      const p = pos.get(id);
      if (el.dataset.fresh !== undefined) {
        el.style.transition = '';
        el.style.transitionDelay = Math.min(+el.dataset.fresh * 14, 900) + 'ms';
        delete el.dataset.fresh;
        setTimeout(() => { el.style.transitionDelay = ''; }, 1300);
      }
      el.style.transform = 'translate(' + p[0] + 'px,' + p[1] + 'px)';
    }
    updateBars();
  }

  function fmtTime(t) {
    const m = Math.floor(t / 60), s = t % 60;
    return m + ':' + String(s).padStart(2, '0');
  }

  function updateBars() {
    $('score').textContent = g.score;
    $('moves').textContent = g.moves;
    $('time').textContent = fmtTime(g.time);
    $('mode').textContent = g.suits === 1 ? 'One suit' : 'Two suits';
    $('runs').innerHTML = Array.from({ length: 8 }, (_, n) => {
      const s = g.done[n];
      return s ? '<i class="on ' + s + '">' + SUIT[s] + '</i>' : '<i></i>';
    }).join('');
    const deals = g.stock.length / 10;
    $('stockCount').textContent = deals || '';
    stockBtn.classList.toggle('empty', deals === 0);
    stockBtn.disabled = !S.canDeal(g);
    stockBtn.setAttribute('aria-label', deals ? 'Deal 10 more cards, ' + deals + ' deals left' : 'No cards left to deal');
    undoBtn.disabled = !g.history.length;
    hintBtn.disabled = g.won;
    stockBtn.classList.remove('hint');
  }

  // ---------- messages ----------
  function toast(text, sub, big, verse) {
    toastEl.textContent = text;
    if (sub) { const s = document.createElement('div'); s.style.fontSize = '15px'; s.style.fontWeight = '500'; s.textContent = sub; toastEl.appendChild(s); }
    if (verse) {
      const q = document.createElement('q'); q.textContent = verse[1]; toastEl.appendChild(q);
      const c = document.createElement('cite'); c.textContent = verse[0] + ' (' + verse[2] + ')'; toastEl.appendChild(c);
    }
    toastEl.classList.toggle('big', !!big);
    toastEl.classList.toggle('low', !!verse);
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('show'), verse ? 5500 : big ? 2600 : 2000);
  }

  function clearHint() {
    for (const el of board.querySelectorAll('.hint')) el.classList.remove('hint');
    stockBtn.classList.remove('hint');
  }

  function cardName(k) { return RANK[k.r] + SUIT[k.s]; }

  // Each press shows the next suggestion; the list resets after any move.
  function doHint() {
    if (g.won || auto) return;
    const key = g.moves + '/' + g.history.length + '/' + g.stock.length;
    if (!hint || hint.key !== key) hint = { key, list: S.hints(g), n: 0 };
    clearHint();
    g.hints = (g.hints || 0) + 1;
    persist();
    const verses = window.HINT_VERSES || [];
    const verse = verses.length ? verses[verseIdx++ % verses.length] : null;
    if (hint.list.length) {
      const m = hint.list[hint.n++ % hint.list.length];
      const col = g.cols[m.c], to = g.cols[m.t];
      for (const k of col.slice(m.i)) els.get(k.id)?.classList.add('hint');
      if (to.length) els.get(to[to.length - 1].id)?.classList.add('hint');
      else board.querySelector('.slot[data-c="' + m.t + '"]')?.classList.add('hint');
      toast('', '', false, verse);
    } else if (S.canDeal(g)) {
      stockBtn.classList.add('hint');
      toast('', '', false, verse);
    } else if (g.stock.length) {
      for (let c = 0; c < 10; c++) if (!g.cols[c].length) board.querySelector('.slot[data-c="' + c + '"]')?.classList.add('hint');
      toast('', '', false, verse);
    } else {
      toast('bruh', 'No moves left. Try Undo, or start a new game.', true);
    }
  }

  function shake(el) {
    if (!el) return;
    el.classList.remove('shake');
    void el.offsetWidth;
    el.classList.add('shake');
  }

  // ---------- actions ----------
  function after(ev) {
    render();
    persist();
    if (ev.won) { setTimeout(celebrate, 500); return; }
    if (ev.runs && ev.runs.length) toast('Run complete!', g.done.length + ' of 8 cleared');
    else if (S.stuck(g)) { toast('bruh', 'No moves left.', true); setTimeout(showStuck, 1600); }
    if (!auto) setTimeout(checkFinish, 60);
  }

  // Autocomplete: once the stock is empty and every card faces up, look for a sure win.
  // If one is found, the game plays it out move by move.
  function checkFinish() {
    if (auto || holdAuto || !g || !S.readyToFinish(g)) return;
    const key = JSON.stringify(g.cols);
    if (key === failedKey) return;
    const sol = S.solve(g, 6000);
    if (!sol) { failedKey = key; return; }
    auto = sol;
    clearHint();
    toast('Looks like a win!', 'Finishing it for you\u2026');
    autoTimer = setTimeout(autoStep, 900);
  }

  function autoStep() {
    if (!auto) return;
    const m = auto.shift();
    const ev = m && S.move(g, m.c, m.i, m.t);
    if (!ev) { stopAuto(); render(); return; }
    if (!auto.length || ev.won) auto = null;
    after(ev);
    if (auto) autoTimer = setTimeout(autoStep, 380);
  }

  function stopAuto() {
    auto = null;
    clearTimeout(autoTimer);
  }

  function doMove(c, i, t) {
    holdAuto = false;
    const ev = S.move(g, c, i, t);
    if (ev) after(ev); else render();
    return !!ev;
  }

  function doDeal() {
    if (!S.canDeal(g)) {
      if (g.stock.length && !g.won) toast('Fill every empty column first', 'Then you can deal more cards.');
      return;
    }
    holdAuto = false;
    after(S.deal(g));
  }

  // Undo stops autocomplete and keeps it off until the player moves again.
  function doUndo() {
    stopAuto();
    holdAuto = true;
    if (S.undo(g)) { render(); persist(); }
  }

  function startNew(suits) {
    stopAuto();
    holdAuto = false;
    for (const el of els.values()) el.remove();
    els.clear();
    pos.clear();
    g = S.newGame(suits);
    render();
    persist();
  }

  // ---------- end of game: verse, note, confetti ----------
  const ORDER = 'familySpider.endOrder.v1';
  function shuffled(n) {
    const a = Array.from({ length: n }, (_, i) => i);
    for (let i = n - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  // Goes through every verse and note in a shuffled order before any repeats.
  function nextEnd() {
    const verses = window.END_VERSES || [], notes = window.END_NOTES || [];
    let st = null;
    try { st = JSON.parse(localStorage.getItem(ORDER)); } catch (e) {}
    if (!st || !Array.isArray(st.v) || st.v.length !== verses.length || st.vi >= verses.length) st = { ...(st || {}), v: shuffled(verses.length), vi: 0 };
    if (!Array.isArray(st.n) || st.n.length !== notes.length || st.ni >= notes.length) { st.n = shuffled(notes.length); st.ni = 0; }
    const verse = verses[st.v[st.vi++]], note = notes[st.n[st.ni++]];
    try { localStorage.setItem(ORDER, JSON.stringify(st)); } catch (e) {}
    return { verse, note };
  }
  function fillEnd(prefix) {
    const { verse, note } = nextEnd();
    $(prefix + 'Verse').textContent = verse ? '\u201c' + verse[1] + '\u201d' : '';
    $(prefix + 'Ref').textContent = verse ? verse[0] + ' (' + verse[2] + ')' : '';
    $(prefix + 'Note').textContent = note || '';
  }

  function showWin() {
    const s = recordWin();
    $('winText').textContent = 'All 8 runs cleared in ' + g.moves + ' moves and ' + fmtTime(g.time) +
      ', with a score of ' + g.score + '. That makes ' + s.won + (s.won === 1 ? ' win' : ' wins') +
      ' on ' + (g.suits === 1 ? 'one suit' : 'two suits') + '.';
    fillEnd('win');
    if (!winDlg.open) winDlg.showModal();
  }

  function showStuck() {
    if (!S.stuck(g) || stuckDlg.open || winDlg.open) return;
    fillEnd('stuck');
    stuckDlg.showModal();
  }

  // A short rising fanfare, made in the browser.
  function fanfare() {
    try {
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
      const times = [0, 0.12, 0.24, 0.36, 0.56, 0.68];
      notes.forEach((f, i) => {
        const o = ac.createOscillator(), v = ac.createGain();
        o.type = 'triangle'; o.frequency.value = f;
        const t = ac.currentTime + times[i];
        v.gain.setValueAtTime(0, t);
        v.gain.linearRampToValueAtTime(0.18, t + 0.02);
        v.gain.exponentialRampToValueAtTime(0.001, t + (i === notes.length - 1 ? 0.9 : 0.3));
        o.connect(v).connect(ac.destination);
        o.start(t); o.stop(t + 1);
      });
      setTimeout(() => ac.close(), 2500);
    } catch (e) {}
  }

  function confetti(canvas, ms) {
    const ctx = canvas.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = canvas.clientWidth, H = canvas.clientHeight;
    canvas.width = W * dpr; canvas.height = H * dpr;
    ctx.scale(dpr, dpr);
    const colors = ['#ffd23f', '#ff5d73', '#3fa7ff', '#7bdc6b', '#ff9f43', '#c77dff', '#ffffff'];
    const parts = [];
    const burst = (x, y, n, spread, up) => {
      for (let i = 0; i < n; i++) {
        const a = -Math.PI / 2 + (Math.random() - 0.5) * spread + (x < W / 3 ? 0.5 : x > W * 2 / 3 ? -0.5 : 0);
        const sp = (up ? 9 : 3) + Math.random() * (up ? 9 : 4);
        parts.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, w: 6 + Math.random() * 6, h: 8 + Math.random() * 10,
          r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.4, c: colors[i % colors.length], round: Math.random() < 0.25, sway: Math.random() * 6 });
      }
    };
    const waves = [[0, () => { burst(0, H, 90, 1.2, true); burst(W, H, 90, 1.2, true); }],
      [500, () => burst(W / 2, H * 0.55, 120, 2.6, true)],
      [1100, () => { for (let i = 0; i < 10; i++) burst(Math.random() * W, -20, 10, 1, false); }],
      [1800, () => { burst(0, H, 60, 1.2, true); burst(W, H, 60, 1.2, true); }]];
    const t0 = performance.now();
    let w = 0;
    function frame(now) {
      const t = now - t0;
      while (w < waves.length && t >= waves[w][0]) waves[w++][1]();
      ctx.clearRect(0, 0, W, H);
      for (const p of parts) {
        p.vy += 0.28; p.vx *= 0.985; p.vy *= 0.985;
        p.x += p.vx + Math.sin((t / 300) + p.sway) * 0.8; p.y += p.vy; p.r += p.vr;
        if (p.y > H + 30) continue;
        ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c;
        if (p.round) { ctx.beginPath(); ctx.arc(0, 0, p.w / 2, 0, 6.283); ctx.fill(); }
        else ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h * Math.abs(Math.cos(p.r * 1.3)) + 2);
        ctx.restore();
      }
      if (t < ms) requestAnimationFrame(frame);
      else ctx.clearRect(0, 0, W, H);
    }
    requestAnimationFrame(frame);
  }

  function celebrate() {
    const party = $('party');
    const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    party.classList.remove('on'); void party.offsetWidth; party.classList.add('on');
    fanfare();
    if (!still) confetti($('confetti'), 5200);
    setTimeout(showWin, still ? 1500 : 3000);
    setTimeout(() => party.classList.remove('on'), still ? 1600 : 5300);
  }

  // ---------- pointer input ----------
  board.addEventListener('pointerdown', (e) => {
    if (e.button > 0 || drag || auto) return;
    const el = e.target.closest('.card');
    if (!el || !el.dataset.cls) return;
    const c = +el.dataset.c, i = +el.dataset.i;
    if (!S.canPick(g, c, i)) { shake(el); return; }
    const ids = g.cols[c].slice(i).map((k) => k.id);
    drag = { c, i, ids, x0: e.clientX, y0: e.clientY, moved: false, pid: e.pointerId };
    board.setPointerCapture(e.pointerId);
  });

  board.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.pid) return;
    const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    if (!drag.moved && Math.hypot(dx, dy) < 8) return;
    drag.moved = true;
    drag.ids.forEach((id, n) => {
      const el = els.get(id), p = pos.get(id);
      el.classList.add('drag');
      el.style.zIndex = 500 + n;
      el.style.transform = 'translate(' + (p[0] + dx) + 'px,' + (p[1] + dy) + 'px)';
    });
  });

  function endDrag(e, cancelled) {
    if (!drag || e.pointerId !== drag.pid) return;
    const d = drag;
    drag = null;
    if (cancelled) { render(); return; }
    if (d.moved) {
      const p = pos.get(d.ids[0]);
      const cx = p[0] + (e.clientX - d.x0) + lay.cw / 2;
      const t = Math.max(0, Math.min(9, Math.round((cx - lay.x0 - lay.cw / 2) / (lay.cw + lay.gap))));
      if (!(t !== d.c && doMove(d.c, d.i, t))) render();
    } else {
      const t = S.bestTarget(g, d.c, d.i);
      if (t >= 0) doMove(d.c, d.i, t);
      else shake(els.get(d.ids[0]));
    }
  }
  board.addEventListener('pointerup', (e) => endDrag(e, false));
  board.addEventListener('pointercancel', (e) => endDrag(e, true));

  // ---------- buttons, dialogs, keys ----------
  stockBtn.addEventListener('click', () => { if (!auto) doDeal(); });
  undoBtn.addEventListener('click', doUndo);
  hintBtn.addEventListener('click', doHint);
  $('newBtn').addEventListener('click', () => newDlg.showModal());

  stuckDlg.addEventListener('click', (e) => {
    const b = e.target.closest('button[value]');
    if (e.target === stuckDlg) { e.preventDefault(); stuckDlg.close(); return; }
    if (!b) return;
    e.preventDefault();
    stuckDlg.close();
    if (b.value === 'undo') doUndo();
    else if (b.value === 'new') newDlg.showModal();
  });

  for (const dlg of [newDlg, winDlg]) {
    dlg.addEventListener('click', (e) => {
      const b = e.target.closest('button[value]');
      if (e.target === dlg) { e.preventDefault(); dlg.close(); return; }
      if (!b) return;
      e.preventDefault();
      dlg.close();
      if (b.value === '1' || b.value === '2') startNew(+b.value);
    });
  }

  document.addEventListener('keydown', (e) => {
    if (newDlg.open || winDlg.open || stuckDlg.open) return;
    const k = e.key.toLowerCase();
    if ((k === 'z' && (e.ctrlKey || e.metaKey)) || (k === 'u' && !e.ctrlKey && !e.metaKey)) { e.preventDefault(); doUndo(); }
    else if (k === 'd' && !e.ctrlKey && !e.metaKey) doDeal();
    else if (k === 'h' && !e.ctrlKey && !e.metaKey) doHint();
    else if (k === 'n' && !e.ctrlKey && !e.metaKey) newDlg.showModal();
  });

  setInterval(() => {
    if (!g || g.won || !g.moves || document.hidden || newDlg.open || winDlg.open || stuckDlg.open) return;
    g.time++;
    $('time').textContent = fmtTime(g.time);
    if (g.time % 5 === 0) persist();
  }, 1000);

  const resizer = new ResizeObserver(() => { if (g) render(); });
  resizer.observe(board);

  // ---------- start ----------
  function start(data) {
    g = (data && Array.isArray(data.cols) && data.cols.length === 10) ? data : (load() || S.newGame(1));
    if (!Array.isArray(g.history)) g.history = [];
    render();
    window.claude?.hot?.snapshot?.(() => g);
    setTimeout(checkFinish, 1200);
  }
  const hot = window.claude?.hot;
  if (hot?.ready) hot.ready(start); else start(hot?.data ?? {});
}
