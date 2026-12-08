/* Eröffnungstrainer 1.3 – Rätsel (mit Wertung), Taktik-Motive, Endspiele, Tagesrätsel, Wiederholung, Import */
window.ETPlusFactory = function (C) {   // C kommt aus app.js: Brett, Speicher, Hilfsfunktionen
  'use strict';
  const { Chess, toGerman, squareName } = window.ChessCore;
  const TB = window.EndgameTB;
  const { $, $$, esc, store } = C;

  /* ---------- Speicher ---------- */
  const PROG_KEY = 'et-plus-v1';
  const PACK_KEY = 'et-plus-packs-v1';
  const DAY = 864e5;
  const SRS_DAYS = [1, 3, 7];
  const START_RATING = 800;
  const normProg = p => {
    if (!p || typeof p !== 'object') p = {};
    if (typeof p.rating !== 'number' || !isFinite(p.rating)) p.rating = START_RATING;
    if (typeof p.rated !== 'number') p.rated = 0;
    if (!Array.isArray(p.history)) p.history = [];
    for (const k of ['items', 'srs', 'motifs', 'endgames']) if (!p[k] || typeof p[k] !== 'object' || Array.isArray(p[k])) p[k] = {};
    if (!p.daily || typeof p.daily !== 'object') p.daily = {};
    p.version = 1;
    return p;
  };
  let P = normProg(store.get(PROG_KEY, null));
  const save = () => store.set(PROG_KEY, P);
  let PACKS = (() => { const x = store.get(PACK_KEY, []); return Array.isArray(x) ? x.filter(k => k && typeof k.key === 'string') : []; })();
  const savePacks = () => store.set(PACK_KEY, PACKS);

  /* ---------- Daten ---------- */
  let BUILT = { motifs: [], puzzles: [], tactics: [], endgames: [] };
  let MOTIFS = [], ITEMS = [], ITEM = {}, ENDS = [], END = {};
  const MOTIF_NAMES = { matt: 'Matt', ablenkung: 'Ablenkung', umwandlung: 'Umwandlung', endspiel: 'Endspiel' };
  function index() {
    MOTIFS = BUILT.motifs.slice(); ITEMS = []; ENDS = BUILT.endgames.slice();
    const add = (list, kind, pack) => list.forEach(x => ITEMS.push(Object.assign({}, x, { kind, pack: pack || null })));
    add(BUILT.puzzles, 'puzzle'); add(BUILT.tactics, 'tactic');
    for (const pk of PACKS) {
      (pk.motifs || []).forEach(m => { if (!MOTIFS.some(x => x.id === m.id)) MOTIFS.push(Object.assign({}, m, { pack: pk.key })); });
      add(pk.puzzles || [], 'puzzle', pk.key); add(pk.tactics || [], 'tactic', pk.key);
      (pk.endgames || []).forEach(e => ENDS.push(Object.assign({}, e, { pack: pk.key })));
    }
    ITEM = {}; ITEMS.forEach(i => { if (typeof i.rating !== 'number') i.rating = i.kind === 'tactic' ? 1000 : 1200; ITEM[i.id] = i; });
    END = {}; ENDS.forEach(e => { END[e.id] = e; });
  }
  const motifName = id => { const m = MOTIFS.find(x => x.id === id); return m ? m.name : (MOTIF_NAMES[id] || id || ''); };

  /* ---------- Übungstage (gemeinsam mit dem Eröffnungstraining) ---------- */
  const dayStr = (t) => { const d = new Date(t || Date.now()); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  function streak() {
    const days = new Set(C.days());
    let cur = 0, t = Date.now();
    if (!days.has(dayStr(t))) t -= DAY;        // heute noch nicht geübt: Serie von gestern zählt noch
    while (days.has(dayStr(t))) { cur++; t -= DAY; }
    const sorted = Array.from(days).sort();
    let best = 0, run = 0, prev = null;
    for (const d of sorted) {
      const ms = new Date(d + 'T12:00:00').getTime();
      run = prev !== null && Math.round((ms - prev) / DAY) === 1 ? run + 1 : 1;
      best = Math.max(best, run); prev = ms;
    }
    return { cur, best, total: days.size, today: days.has(dayStr()) };
  }

  /* ---------- Wertung ---------- */
  function rate(item, clean) {
    const K = P.rated < 20 ? 40 : 24;
    const exp = 1 / (1 + Math.pow(10, (item.rating - P.rating) / 400));
    const before = P.rating;
    P.rating = Math.max(400, Math.round(P.rating + K * ((clean ? 1 : 0) - exp)));
    P.rated++;
    P.history.push({ t: Date.now(), r: P.rating });
    if (P.history.length > 400) P.history = P.history.slice(-400);
    return P.rating - before;
  }

  /* ---------- Wiederholung 1 / 3 / 7 Tage ---------- */
  function srsFail(id) { P.srs[id] = { stage: 1, due: Date.now() + SRS_DAYS[0] * DAY }; }
  function srsSuccess(id) {
    const s = P.srs[id];
    if (!s || s.due > Date.now()) return null;
    if (s.stage >= SRS_DAYS.length) { delete P.srs[id]; return 'fertig'; }
    s.stage++; s.due = Date.now() + SRS_DAYS[s.stage - 1] * DAY;
    return s.stage;
  }
  const dueItems = () => Object.keys(P.srs).filter(id => ITEM[id] && P.srs[id].due <= Date.now()).sort((a, b) => P.srs[a].due - P.srs[b].due);
  const nextDue = () => { const l = Object.keys(P.srs).filter(id => ITEM[id]).map(id => P.srs[id].due).sort((a, b) => a - b); return l[0] || 0; };

  /* ---------- Auswahl ---------- */
  function pickPuzzle(excludeId) {
    const target = P.rating + 40;
    const fresh = ITEMS.filter(i => !P.items[i.id] && i.id !== excludeId);
    if (fresh.length) {
      fresh.sort((a, b) => Math.abs(a.rating - target) - Math.abs(b.rating - target));
      const near = fresh.slice(0, Math.min(4, fresh.length)).filter(i => Math.abs(i.rating - target) <= Math.abs(fresh[0].rating - target) + 120);
      return { item: near[Math.floor(Math.random() * near.length)], rated: true };
    }
    // alle schon gesehen: lange nicht gesehene in passender Stärke wiederholen (ohne Wertung)
    const old = ITEMS.filter(i => i.id !== excludeId).sort((a, b) => (P.items[a.id].last || 0) - (P.items[b.id].last || 0)).slice(0, 12);
    if (!old.length) return null;
    old.sort((a, b) => Math.abs(a.rating - target) - Math.abs(b.rating - target));
    return { item: old[0], rated: false, repeat: true };
  }
  function dailyItem() {
    const today = dayStr();
    if (P.daily.date === today && ITEM[P.daily.id]) return ITEM[P.daily.id];
    let h = 0; for (const ch of today) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
    const fresh = ITEMS.filter(i => !P.items[i.id]);
    const pool = (fresh.length ? fresh : ITEMS).filter(i => Math.abs(i.rating - P.rating) <= 200);
    const list = pool.length ? pool : (fresh.length ? fresh : ITEMS);
    if (!list.length) return null;
    const it = list.slice().sort((a, b) => a.id < b.id ? -1 : 1)[h % list.length];
    P.daily = { date: today, id: it.id, done: false, ok: false };
    save();
    return it;
  }

  /* =================== Gemeinsamer Aufgaben-Läufer =================== */
  const U = { board: null, item: null, game: null, step: 0, user: 'w', mode: 'raetsel', rated: false, mistakes: 0, helped: false, finished: false, busy: false, played: [], last: null, queue: null, motif: null, promo: null };
  const MODE_LABEL = { raetsel: 'Rätsel', taktik: 'Taktik', tages: 'Tagesrätsel', wiederholung: 'Wiederholung' };
  function ensureBoard() { if (!U.board) U.board = new C.Board($('#px-u-board'), { onMove: uMove, color: () => U.user }); }
  function startItem(item, mode, rated) {
    C.enter('uebung');
    ensureBoard();
    Object.assign(U, { item, mode, rated: !!rated, game: new Chess(item.fen), step: 0, mistakes: 0, helped: false, finished: false, busy: false, played: [], last: null, promo: null });
    U.user = U.game.turn;
    U.board.interactive = true;
    U.board.setOrientation(U.user);
    U.board.setArrows([]); U.board.setHint(-1);
    U.board.set(U.game, lastOf(item));
    $('#px-u-mode').textContent = MODE_LABEL[mode] + (rated ? ' · gewertet' : '');
    const sb = $('#px-u-side'); sb.className = 'side-badge ' + U.user; sb.textContent = U.user === 'w' ? 'Weiß am Zug' : 'Schwarz am Zug';
    const n = (item.moves.length + 1) / 2;
    const reveal = mode === 'taktik';   // im Rätselmodus wird das Thema erst nach dem Lösen verraten
    $('#px-u-title').textContent = reveal ? (item.title || motifName(item.motif)) : (mode === 'tages' ? 'Tagesrätsel' : 'Rätsel');
    $('#px-u-sub').textContent = `Schwierigkeit ${item.rating}` + (reveal && item.title && item.motif ? ' · ' + motifName(item.motif) : '') + ` · ${n} eigene${n === 1 ? 'r' : ''} Zug${n === 1 ? '' : 'e'}`;
    $('#px-u-result').hidden = true; $('#px-u-promo').hidden = true;
    $('#px-u-hint').disabled = false; $('#px-u-solve').disabled = false;
    const lm = typeof item.last === 'string' && /^[a-h][1-8][a-h][1-8]$/.test(item.last) ? `Dein Gegner hat zuletzt von ${item.last.slice(0, 2)} nach ${item.last.slice(2, 4)} gezogen (gelb markiert). ` : '';
    uFeedback('', `<p>${lm}Finde den besten Zug für ${U.user === 'w' ? 'Weiß' : 'Schwarz'}.${mode === 'taktik' && item.motif ? ' Thema: ' + esc(motifName(item.motif)) + '.' : ''}</p>`);
    $('#px-u-rating').textContent = P.rating;
    uMoves();
  }
  function uFeedback(kind, html) { const f = $('#px-u-feedback'); f.className = 'block feedback ' + kind; f.innerHTML = html; }
  function uMoves() {
    const startPly = U.game.history.length - U.played.length;
    const g0 = new Chess(U.item.fen);
    const black = g0.turn === 'b';
    let html = '', n = g0.full;
    U.played.forEach((san, i) => {
      const white = (i % 2 === 0) !== black;
      if (white) html += `<li><span class="num">${n}.</span>`;
      else if (i === 0) html += `<li><span class="num">${n}…</span>`;
      html += `<span class="m">${esc(toGerman(san))}</span>`;
      if (!white) { html += '</li>'; n++; }
    });
    $('#px-u-moves').innerHTML = html || '<li class="lead">Noch keine Züge.</li>';
    void startPly;
  }
  const cleanSan = s => String(s).replace(/[+#!?]/g, '');
  /* Letzter Zug des Gegners vor dem Rätsel (z. B. bei Lichess-Rätseln), Feld „last“ wie „e7e5“ */
  const sqIdx = n => (n.charCodeAt(1) - 49) * 8 + (n.charCodeAt(0) - 97);
  const lastOf = it => (typeof it.last === 'string' && /^[a-h][1-8][a-h][1-8]$/.test(it.last)) ? { from: sqIdx(it.last.slice(0, 2)), to: sqIdx(it.last.slice(2, 4)) } : null;
  function uMove({ from, to }) {
    if (U.finished || U.busy) return false;
    const legal = U.game.moves().filter(m => m.from === from && m.to === to);
    if (!legal.length) return false;
    if (legal.length > 1 && legal[0].promotion) { askPromo(legal, m => uTry(m)); return true; }
    return uTry(legal[0]);
  }
  function askPromo(legal, done) {
    const box = $('#' + (U.board && !$('#view-uebung').hidden ? 'px-u-promo' : 'px-e-promo'));
    const names = { Q: 'Dame', R: 'Turm', B: 'Läufer', N: 'Springer' };
    box.hidden = false;
    box.innerHTML = '<p><strong>Umwandeln in:</strong></p><div class="row">' + ['Q', 'R', 'B', 'N'].map(p => `<button type="button" class="btn small" data-promo="${p}">${names[p]}</button>`).join('') + '<button type="button" class="btn small" data-promo="">Abbrechen</button></div>';
    box.onclick = e => {
      const b = e.target.closest('[data-promo]'); if (!b) return;
      box.hidden = true; box.onclick = null;
      const m = legal.find(x => x.promotion === b.dataset.promo);
      if (m) done(m);
    };
  }
  function uTry(m) {
    const exp = U.item.moves[U.step];
    const last = U.step === U.item.moves.length - 1;
    let ok = cleanSan(m.san) === cleanSan(exp);
    if (!ok && last) {
      U.game._make(m); const mate = U.game.inCheck() && !U.game.moves().length; U.game.undo();
      const alt = (U.item.alt || []).map(cleanSan);
      if (mate || alt.includes(cleanSan(m.san))) ok = true;
    }
    if (!ok) { uWrong(m); return false; }
    U.game.move(m.san); U.last = m; U.played.push(m.san);
    U.board.setArrows([]); U.board.setHint(-1);
    U.board.set(U.game, m); U.board.flash(m.to, 'ok');
    uMoves();
    U.step++;
    if (U.step >= U.item.moves.length) { uFinish(); return true; }
    uFeedback('good', '<p><strong>Richtig!</strong> Mal sehen, was dein Gegner antwortet …</p>');
    U.busy = true;
    setTimeout(() => {
      const rep = U.game.move(U.item.moves[U.step]);
      U.busy = false;
      if (!rep) { uFinish(); return; }
      U.played.push(rep.san); U.last = rep; U.step++;
      U.board.set(U.game, rep); uMoves();
      uFeedback('', `<p>Dein Gegner spielt <span class="mv">${esc(toGerman(rep.san))}</span>. Und jetzt?</p>`);
    }, 650);
    return true;
  }
  function uWrong(m) {
    if (!U.mistakes && !U.helped) noteFirstFail();
    U.mistakes++;
    U.board.flash(m.to, 'bad'); U.board.shake();
    let html = `<p><strong>Das ist nicht der beste Zug.</strong> ${esc(toGerman(m.san))} lässt den Vorteil liegen. Versuch es noch einmal.</p>`;
    if (U.item.hint) html += `<p>Tipp: ${esc(U.item.hint)}</p>`;
    if (U.mistakes >= 2) {
      const e = U.game.moves().find(x => cleanSan(x.san) === cleanSan(U.item.moves[U.step]));
      if (e) { U.board.setHint(e.from); html += `<p>Die richtige Figur ist markiert.</p>`; }
    }
    uFeedback('bad', html);
  }
  function noteFirstFail() { /* Wertung erst beim Abschluss */ }
  function uHint() {
    if (U.finished || U.busy) return;
    U.helped = true;
    const e = U.game.moves().find(x => cleanSan(x.san) === cleanSan(U.item.moves[U.step]));
    if (!e) return;
    U.board.setHint(e.from);
    const pn = { p: 'Bauern', r: 'Turm', n: 'Springer', b: 'Läufer', q: 'Dame', k: 'König' }[e.piece.toLowerCase()];
    uFeedback('', `<p><strong>Tipp:</strong> Ziehe mit ${e.piece.toLowerCase() === 'q' ? 'der' : 'dem'} markierten ${pn} (Feld ${squareName(e.from)}).${U.item.hint ? ' ' + esc(U.item.hint) : ''}</p><p class="help">Mit Tipp zählt das Rätsel als nicht gelöst und kommt zur Wiederholung.</p>`);
  }
  function uSolve() {
    if (U.finished || U.busy) return;
    U.helped = true; U.busy = true;
    const play = () => {
      if (U.step >= U.item.moves.length) { U.busy = false; uFinish(); return; }
      const mv = U.game.move(U.item.moves[U.step]);
      U.played.push(mv.san); U.last = mv; U.step++;
      U.board.set(U.game, mv); U.board.setArrows([{ from: mv.from, to: mv.to }]); uMoves();
      setTimeout(play, 900);
    };
    uFeedback('', '<p>So geht die Lösung:</p>');
    play();
  }
  function uFinish() {
    U.finished = true; U.board.interactive = false;
    $('#px-u-hint').disabled = true; $('#px-u-solve').disabled = true;
    const it = U.item, clean = !U.mistakes && !U.helped;
    const rec = P.items[it.id] || (P.items[it.id] = { tries: 0, solved: 0, first: null, last: 0 });
    const firstTime = rec.tries === 0;
    rec.tries++; if (clean) rec.solved++; if (rec.first === null) rec.first = clean; rec.last = Date.now();
    if (it.motif) { const ms = P.motifs[it.motif] || (P.motifs[it.motif] = { ok: 0, total: 0 }); ms.total++; if (clean) ms.ok++; }
    let delta = null;
    if (U.rated && firstTime) delta = rate(it, clean);
    let srsMsg = '';
    if (!clean) { srsFail(it.id); srsMsg = 'Dieses Rätsel kommt morgen zur Wiederholung, dann nach 3 und nach 7 Tagen.'; }
    else { const r = srsSuccess(it.id); if (r === 'fertig') srsMsg = 'Wiederholung abgeschlossen – das sitzt!'; else if (r) srsMsg = `Gut! Nächste Wiederholung in ${SRS_DAYS[r - 1]} Tagen.`; }
    if (U.mode === 'tages' || (P.daily.date === dayStr() && P.daily.id === it.id && !P.daily.done)) { P.daily.done = true; P.daily.ok = clean; }
    save(); C.markDay();
    $('#px-u-title').textContent = it.title || motifName(it.motif) || 'Rätsel';
    if (it.motif) $('#px-u-sub').textContent = `Schwierigkeit ${it.rating} · Thema: ${motifName(it.motif)}`;
    const head = clean ? 'Gelöst!' : (U.helped ? 'Gelöst mit Hilfe.' : `Gelöst nach ${U.mistakes} Fehlversuch${U.mistakes === 1 ? '' : 'en'}.`);
    $('#px-u-rating').textContent = P.rating;
    let html = `<p><strong>${head}</strong>${delta !== null ? ` Deine Wertung: <strong>${P.rating}</strong> (${delta >= 0 ? '+' : ''}${delta}).` : ''}</p>`;
    if (it.explain) html += `<p>${esc(it.explain)}</p>`;
    if (srsMsg) html += `<p class="help">${srsMsg}</p>`;
    const nextLabel = U.mode === 'tages' ? 'Zurück zu Heute' : U.mode === 'wiederholung' ? (dueItems().length ? 'Nächste Wiederholung' : 'Fertig') : U.mode === 'taktik' ? 'Nächste Übung' : 'Nächstes Rätsel';
    html += `<div class="row"><button type="button" class="btn primary" id="px-u-next">${nextLabel}</button><button type="button" class="btn" id="px-u-again">Noch einmal ansehen</button></div>`;
    const r = $('#px-u-result'); r.hidden = false; r.innerHTML = html;
    uFeedback(clean ? 'good' : '', clean ? '<p><strong>Stark!</strong></p>' : '<p>Weiter geht’s.</p>');
    $('#px-u-next').focus({ preventScroll: true });
  }
  function uNext() {
    if (U.mode === 'tages') { C.goTab('heute'); return; }
    if (U.mode === 'wiederholung') { const d = dueItems(); if (d.length) startItem(ITEM[d[0]], 'wiederholung', false); else C.goTab('raetsel'); return; }
    if (U.mode === 'taktik') { const it = nextTactic(U.motif, U.item.id); if (it) startItem(it, 'taktik', false); else openMotif(U.motif); return; }
    const p = pickPuzzle(U.item.id);
    if (p) startItem(p.item, 'raetsel', p.rated); else C.goTab('raetsel');
  }

  /* =================== Rätsel-Übersicht =================== */
  function renderRaetsel() {
    const tried = ITEMS.filter(i => P.items[i.id]).length;
    const cleanN = ITEMS.filter(i => P.items[i.id] && P.items[i.id].first).length;
    const due = dueItems().length;
    $('#px-r-totals').innerHTML = [
      [P.rating, 'deine Rätsel-Wertung'],
      [tried + '/' + ITEMS.length, 'Rätsel versucht'],
      [tried ? Math.round(cleanN / tried * 100) + ' %' : '–', 'im ersten Versuch gelöst'],
      [due, 'Wiederholungen fällig']
    ].map(([n, t]) => `<div class="total"><span class="n">${n}</span><span class="t">${t}</span></div>`).join('');
    const fresh = ITEMS.length - tried;
    $('#px-r-note').textContent = fresh ? `Noch ${fresh} neue Rätsel. Die Auswahl passt sich deiner Wertung an.` : 'Du hast alle Rätsel schon gesehen. Jetzt kommen Wiederholungen ohne Wertung – oder importiere neue Rätsel.';
    $('#px-r-review').textContent = due ? `Fehler wiederholen (${due})` : 'Fehler wiederholen';
    $('#px-r-review').disabled = !due;
    const nd = nextDue();
    $('#px-r-review-note').textContent = !due && nd ? 'Nächste Wiederholung am ' + new Date(nd).toLocaleDateString('de-AT') + '.' : '';
    const d = dailyItem();
    $('#px-r-daily').textContent = P.daily.done ? 'Tagesrätsel ✓' : 'Tagesrätsel';
    $('#px-r-daily').disabled = !d;
  }
  function startRaetsel() { const p = pickPuzzle(); if (p) startItem(p.item, 'raetsel', p.rated); }
  function startReview() { const d = dueItems(); if (d.length) startItem(ITEM[d[0]], 'wiederholung', false); }
  function startDaily() { const it = dailyItem(); if (it) startItem(it, 'tages', !P.items[it.id]); }

  /* =================== Taktik =================== */
  const tacticsOf = mid => ITEMS.filter(i => i.kind === 'tactic' && i.motif === mid).sort((a, b) => a.rating - b.rating);
  function motifStats(mid) {
    const list = tacticsOf(mid);
    const solved = list.filter(i => P.items[i.id] && P.items[i.id].solved > 0).length;
    const ms = P.motifs[mid];
    return { n: list.length, solved, pct: ms && ms.total ? Math.round(ms.ok / ms.total * 100) : null };
  }
  function renderTaktik() {
    $('#px-t-list').innerHTML = MOTIFS.filter(m => tacticsOf(m.id).length).map(m => {
      const s = motifStats(m.id);
      return `<button type="button" class="op-card px-card" data-motif="${esc(m.id)}">
        <span class="title">${esc(m.name)}${m.pack ? ' <span class="fq neben">importiert</span>' : ''}</span>
        <span class="px-text">${esc(m.explain.split('. ')[0])}.</span>
        <span class="st-bar" role="img" aria-label="${s.solved} von ${s.n} gelöst"><span style="width:${s.n ? Math.round(s.solved / s.n * 100) : 0}%"></span></span>
        <span class="sub">${s.solved} von ${s.n} gelöst${s.pct !== null ? ' · Trefferquote ' + s.pct + ' %' : ''}</span></button>`;
    }).join('') || '<p class="lead">Keine Taktik-Übungen vorhanden.</p>';
  }
  const TM = { motif: null, board: null, game: null, ply: 0 };
  function openMotif(mid) {
    const m = MOTIFS.find(x => x.id === mid); if (!m) return;
    C.enter('taktik-motiv');
    TM.motif = m; U.motif = mid;
    if (!TM.board) TM.board = new C.Board($('#px-tm-board'), {});
    $('#px-tm-name').textContent = m.name;
    $('#px-tm-explain').textContent = m.explain;
    const s = motifStats(mid);
    $('#px-tm-stat').textContent = `${s.solved} von ${s.n} Übungen gelöst` + (s.pct !== null ? ` · Trefferquote ${s.pct} %` : '');
    tmGo(0);
  }
  function tmGo(ply) {
    const ex = TM.motif.example;
    $('#px-tm-board').closest('.board-col').hidden = !ex;
    if (!ex) { $('#px-tm-note').textContent = ''; return; }
    const g = new Chess(ex.fen); let last = null;
    TM.ply = Math.max(0, Math.min(ply, ex.moves.length));
    for (let i = 0; i < TM.ply; i++) last = g.move(ex.moves[i]);
    TM.board.setOrientation(new Chess(ex.fen).turn);
    TM.board.set(g, last);
    TM.board.setArrows(TM.ply < ex.moves.length ? (() => { const n = new Chess(g.fen()).move(ex.moves[TM.ply]); return n ? [{ from: n.from, to: n.to }] : []; })() : []);
    $('#px-tm-note').innerHTML = TM.ply < ex.moves.length
      ? `<p><strong>Beispiel</strong> – Schritt ${TM.ply + 1} von ${ex.moves.length}: Der Pfeil zeigt den nächsten Zug (${esc(toGerman(new Chess(g.fen()).moves().find(x => cleanSan(x.san) === cleanSan(ex.moves[TM.ply])).san))}). Tippe auf ▶.</p>`
      : `<p><strong>Beispiel:</strong> ${esc(ex.explain || '')}</p>`;
  }
  function nextTactic(mid, exclude) {
    const list = tacticsOf(mid);
    const due = list.filter(i => P.srs[i.id] && P.srs[i.id].due <= Date.now() && i.id !== exclude);
    if (due.length) return due[0];
    const fresh = list.filter(i => !P.items[i.id] && i.id !== exclude);
    if (fresh.length) return fresh[0];
    const unsolved = list.filter(i => !(P.items[i.id] && P.items[i.id].solved) && i.id !== exclude);
    if (unsolved.length) return unsolved[0];
    return exclude ? null : list[0];
  }

  /* =================== Endspiele =================== */
  const STUFEN = { anfaenger: 'Anfänger', fortgeschritten: 'Fortgeschritten', profi: 'Profi' };
  function renderEndspiele() {
    const groups = [];
    ENDS.forEach(e => { const g = e.group || 'Weitere'; if (!groups.includes(g)) groups.push(g); });
    $('#px-e-list').innerHTML = groups.map(g => `<div class="op-group"><h2 class="label">${esc(g)}</h2><div class="op-cards">` +
      ENDS.filter(e => (e.group || 'Weitere') === g).map(e => {
        const s = P.endgames[e.id];
        return `<button type="button" class="op-card px-card" data-end="${esc(e.id)}"><span class="title">${esc(e.name)}${s && s.done ? ' <span class="px-ok" aria-label="geschafft">✓</span>' : ''}</span>
          <span class="sub">${STUFEN[e.stufe] ? `<span class="lv lv-${e.stufe}">${STUFEN[e.stufe]}</span>` : ''}<span>${e.type === 'spielen' ? 'gegen die App spielen' : 'Lehrstellung Zug für Zug'}</span><span>Ziel: ${e.goal === 'remis' ? 'Remis halten' : 'Gewinnen'}</span>${e.pack ? '<span class="fq neben">importiert</span>' : ''}</span></button>`;
      }).join('') + '</div></div>').join('') || '<p class="lead">Keine Endspiele vorhanden.</p>';
  }
  const E = { e: null, board: null, game: null, user: 'w', moves: [], step: 0, busy: false, over: false, errors: 0, ownMoves: 0, warnedAt: -1, showEval: store.get('et-e-eval', false), startFen: null };
  function openEnd(id, fen) {
    const e = END[id]; if (!e) return;
    C.enter('endspiel');
    if (!E.board) E.board = new C.Board($('#px-e-board'), { onMove: eMove, color: () => E.user });
    Object.assign(E, { e, game: new Chess(fen || e.fen), step: 0, busy: false, over: false, errors: 0, ownMoves: 0, startFen: fen || e.fen, hist: [] });
    E.user = E.game.turn;
    E.board.interactive = true;
    E.board.setOrientation(E.user); E.board.setArrows([]); E.board.setHint(-1);
    E.board.set(E.game, null);
    $('#px-e-name').textContent = e.name;
    $('#px-e-badges').innerHTML = `<span class="side-badge ${E.user}">Du spielst ${E.user === 'w' ? 'Weiß' : 'Schwarz'}</span>${STUFEN[e.stufe] ? `<span class="lv lv-${e.stufe}">${STUFEN[e.stufe]}</span>` : ''}<span class="eco">Ziel: ${e.goal === 'remis' ? 'Remis halten' : 'Gewinnen'}</span>`;
    $('#px-e-intro').textContent = e.intro || '';
    $('#px-e-result').hidden = true; $('#px-e-promo').hidden = true;
    $('#px-e-random').hidden = !(e.type === 'spielen' && /^[KQRkqr]/.test('K') && TB.classify(new Chess(e.fen).board) && TB.classify(new Chess(e.fen).board).t !== 'P');
    $('#px-e-undo').hidden = e.type !== 'spielen';
    $('#px-e-evalrow').hidden = e.type !== 'spielen';
    $('#px-e-eval').checked = E.showEval;
    ['px-e-hint', 'px-e-undo'].forEach(i => { $('#' + i).disabled = false; });
    eMovesList();
    if (e.type === 'spielen') {
      const c = TB.classify(E.game.board);
      eFeedback('', '<p>Die Endspiel-Datenbank wird vorbereitet …</p>');
      E.busy = true;
      setTimeout(() => {
        TB.build(c ? c.t : 'Q');
        E.busy = false;
        eFeedback('', `<p>Du bist am Zug. ${e.goal === 'remis' ? 'Halte das Remis!' : 'Gewinne die Stellung!'}</p>`);
        eStatus();
      }, 30);
    } else {
      eFeedback('', `<p>Spiele die Lehrzüge für ${E.user === 'w' ? 'Weiß' : 'Schwarz'}. Bei einem falschen Zug bekommst du einen Tipp.</p>`);
      $('#px-e-status').textContent = '';
    }
  }
  function eFeedback(kind, html) { const f = $('#px-e-feedback'); f.className = 'block feedback ' + kind; f.innerHTML = html; }
  function eMovesList() {
    const g0 = new Chess(E.startFen); let n = g0.full, html = '';
    const black = g0.turn === 'b';
    const list = E.game.history.map(h => (h.move && h.move.san) || "");
    list.forEach((san, i) => {
      const white = (i % 2 === 0) !== black;
      if (white) html += `<li><span class="num">${n}.</span>`; else if (i === 0) html += `<li><span class="num">${n}…</span>`;
      html += `<span class="m">${esc(toGerman(san))}</span>`;
      if (!white) { html += '</li>'; n++; }
    });
    $('#px-e-moves').innerHTML = html || '<li class="lead">Noch keine Züge.</li>';
  }
  /* Bewertung aus Sicht des Nutzers */
  function userEval() {
    const pr = TB.probe(E.game.board, E.game.turn);
    if (!pr) return null;
    const mine = E.game.turn === E.user;
    let res = pr.result;
    if (!mine) res = res === 'win' ? 'loss' : res === 'loss' ? 'win' : 'draw';
    return { res, moves: Math.ceil(pr.plies / 2) };
  }
  function eStatus() {
    if (E.e.type !== 'spielen') return;
    const ev = userEval();
    const el = $('#px-e-status');
    if (!E.showEval || !ev) { el.textContent = ''; return; }
    el.textContent = ev.res === 'win' ? `Datenbank: Gewinn für dich (Matt bzw. Umwandlung in höchstens ${ev.moves} Zügen bei bestem Spiel).` : ev.res === 'loss' ? `Datenbank: Bei bestem Spiel verlierst du (in ${ev.moves} Zügen).` : 'Datenbank: Remis bei bestem Spiel.';
  }
  function eMove({ from, to }) {
    if (E.over || E.busy) return false;
    const legal = E.game.moves().filter(m => m.from === from && m.to === to);
    if (!legal.length) return false;
    if (legal.length > 1 && legal[0].promotion) { askPromoE(legal); return true; }
    return E.e.type === 'spielen' ? ePlay(legal[0]) : eLesson(legal[0]);
  }
  function askPromoE(legal) {
    const box = $('#px-e-promo');
    const names = { Q: 'Dame', R: 'Turm', B: 'Läufer', N: 'Springer' };
    box.hidden = false;
    box.innerHTML = '<p><strong>Umwandeln in:</strong></p><div class="row">' + ['Q', 'R', 'B', 'N'].map(p => `<button type="button" class="btn small" data-promo="${p}">${names[p]}</button>`).join('') + '</div>';
    box.onclick = ev => { const b = ev.target.closest('[data-promo]'); if (!b) return; box.hidden = true; const m = legal.find(x => x.promotion === b.dataset.promo); if (m) (E.e.type === 'spielen' ? ePlay : eLesson)(m); };
  }
  /* ----- gegen die App spielen ----- */
  function terminal(g) {
    const moves = g.moves();
    if (!moves.length) return g.inCheck() ? 'matt' : 'patt';
    const pcs = g.board.filter(Boolean);
    if (pcs.length === 2) return 'kk';
    return null;
  }
  function ePlay(m) {
    const before = userEval();
    E.game.move(m.san);
    E.ownMoves++;
    E.board.set(E.game, m); E.board.setArrows([]); E.board.setHint(-1);
    eMovesList();
    const t = terminal(E.game);
    if (t) return eEnd(t, true), true;
    const promoted = !!m.promotion;
    const after = userEval();
    let warn = '';
    if (before && after) {
      if (before.res === 'win' && after.res !== 'win') { E.errors++; warn = after.res === 'draw' ? 'Achtung: Mit diesem Zug ist der Gewinn weg – jetzt ist es bei bestem Spiel nur noch remis.' : 'Achtung: Jetzt verlierst du sogar.'; }
      else if (before.res === 'draw' && after.res === 'loss') { E.errors++; warn = 'Achtung: Mit diesem Zug verlierst du bei bestem Spiel des Gegners.'; }
      else if (before.res === 'win' && after.res === 'win' && after.moves > before.moves + 1 && E.e.goal === 'gewinn') { warn = 'Der Zug gewinnt noch, aber es ginge schneller.'; }
    }
    if (promoted && E.e.goal === 'gewinn' && after && after.res === 'win') return eEnd('umwandlung', true), true;
    if (E.e.goal === 'remis' && E.ownMoves >= 15 && after && after.res !== 'loss') return eEnd('gehalten', true), true;
    eFeedback(warn ? 'bad' : '', warn ? `<p><strong>${esc(warn)}</strong> Mit „Zug zurück“ kannst du es noch einmal versuchen.</p>` : '<p>Gut. Die App antwortet …</p>');
    eStatus();
    E.busy = true;
    setTimeout(eReply, 550);
    return true;
  }
  function eReply() {
    E.busy = false;
    if (E.over) return;
    const best = TB.bestMove(E.game);
    if (!best) return;
    const m = E.game.moves().find(x => x.from === best.move.from && x.to === best.move.to && x.promotion === best.move.promotion);
    E.game.move(m.san);
    E.board.set(E.game, m); eMovesList();
    const t = terminal(E.game);
    if (t) return eEnd(t, false);
    if (m.promotion && E.e.goal === 'remis') return eEnd('gegner-umwandlung', false);
    const f = $('#px-e-feedback');
    if (!f.classList.contains('bad')) eFeedback('', `<p>Die App spielt <span class="mv">${esc(toGerman(m.san))}</span>. Du bist am Zug.</p>`);
    else f.insertAdjacentHTML('beforeend', `<p>Die App spielt <span class="mv">${esc(toGerman(m.san))}</span>.</p>`);
    eStatus();
  }
  function eEnd(kind, byUser) {
    E.over = true; E.board.interactive = false;
    $('#px-e-hint').disabled = true;
    const goal = E.e.goal;
    let ok = false, text = '';
    if (kind === 'matt') { ok = byUser && goal === 'gewinn'; text = byUser ? 'Matt! Du hast gewonnen.' : 'Matt – die App hat gewonnen.'; }
    else if (kind === 'patt') { ok = goal === 'remis'; text = byUser && goal === 'gewinn' ? 'Patt! Der König kann nicht mehr ziehen, steht aber nicht im Schach. Das ist nur remis.' : 'Patt – remis.'; }
    else if (kind === 'kk') { ok = goal === 'remis'; text = goal === 'remis' ? 'Die letzte Figur ist geschlagen: remis!' : 'Deine letzte Figur ist weg: nur noch remis.'; }
    else if (kind === 'umwandlung') { ok = true; text = 'Der Bauer wird zur Dame – gewonnen! Den Rest (Matt mit der Dame) kannst du in der Übung „Matt mit der Dame“ trainieren.'; }
    else if (kind === 'gehalten') { ok = true; text = 'Du hast 15 Züge lang das Remis gehalten. Geschafft!'; }
    else if (kind === 'gegner-umwandlung') { ok = false; text = 'Der Bauer ist durchgekommen. Versuch es noch einmal.'; }
    const s = P.endgames[E.e.id] || (P.endgames[E.e.id] = { done: false, tries: 0, clean: false });
    s.tries++; s.last = Date.now(); if (ok) { s.done = true; if (!E.errors) s.clean = true; }
    save(); C.markDay();
    const r = $('#px-e-result'); r.hidden = false;
    r.innerHTML = `<p><strong>${esc(text)}</strong></p>${ok && E.e.explain ? `<p>${esc(E.e.explain)}</p>` : ''}${ok && E.errors ? `<p class="help">Unterwegs gab es ${E.errors} ungenaue${E.errors === 1 ? 'n Zug' : ' Züge'}.</p>` : ''}
      <div class="row"><button type="button" class="btn primary" id="px-e-again">Noch einmal</button><button type="button" class="btn" id="px-e-list-back">Alle Endspiele</button></div>`;
    eFeedback(ok ? 'good' : 'bad', `<p>${ok ? 'Sehr gut!' : 'Nicht geschafft.'}</p>`);
  }
  function eUndo() {
    if (E.busy || E.e.type !== 'spielen') return;
    // bis zum letzten eigenen Zug zurück
    let n = 0;
    while (E.game.history.length) { const h = E.game.history[E.game.history.length - 1]; E.game.undo(); n++; if (h.turn === E.user) break; }
    if (!n) return;
    E.ownMoves = Math.max(0, E.ownMoves - 1);
    E.over = false; E.board.interactive = true; $('#px-e-hint').disabled = false;
    $('#px-e-result').hidden = true;
    const h = E.game.history[E.game.history.length - 1];
    E.board.set(E.game, h ? h.move : null); eMovesList(); eStatus();
    eFeedback('', '<p>Zug zurückgenommen. Du bist am Zug.</p>');
  }
  function eHint() {
    if (E.over || E.busy) return;
    let mv = null;
    if (E.e.type === 'spielen') { const b = TB.bestMove(E.game); if (b) mv = b.move; }
    else { mv = E.game.moves().find(x => cleanSan(x.san) === cleanSan(E.e.moves[E.step])); E.helped = true; }
    if (!mv) return;
    E.board.setArrows([{ from: mv.from, to: mv.to }]);
    eFeedback('', '<p><strong>Tipp:</strong> Der Pfeil zeigt einen guten Zug.</p>');
  }
  function eRandom() {
    const c = TB.classify(new Chess(E.e.fen).board); if (!c) return;
    const t = c.t;
    const tb = TB.build(t);
    for (let k = 0; k < 5000; k++) {
      const wk = Math.floor(Math.random() * 64), bk = Math.floor(Math.random() * 64), x = Math.floor(Math.random() * 64);
      const i = (wk * 64 + bk) * 64 + x;
      const v = tb.W[i];
      if (v >= 254 || v < 11) continue;
      const b = Array(64).fill(null); b[wk] = 'K'; b[bk] = 'k'; b[x] = t;
      const g = new Chess(); g.board = b; g.turn = 'w'; g.castling = ''; g.ep = -1;
      openEnd(E.e.id, g.fen());
      eFeedback('', '<p>Neue Zufallsstellung. Du spielst Weiß und bist am Zug.</p>');
      return;
    }
  }
  /* ----- Lehrstellung ----- */
  function eLesson(m) {
    const exp = E.e.moves[E.step];
    if (cleanSan(m.san) !== cleanSan(exp)) {
      E.errors++;
      E.board.flash(m.to, 'bad'); E.board.shake();
      const e = E.game.moves().find(x => cleanSan(x.san) === cleanSan(exp));
      if (E.errors >= 2 && e) E.board.setHint(e.from);
      eFeedback('bad', `<p><strong>Das ist nicht der Lehrzug.</strong> Überlege noch einmal.${E.e.comments && E.e.comments[E.step + 1] ? ' Tipp: ' + esc(E.e.comments[E.step + 1].split('.')[0]) + '.' : ''}</p>`);
      return false;
    }
    E.game.move(m.san); E.step++;
    E.board.set(E.game, m); E.board.setHint(-1); E.board.setArrows([]); eMovesList();
    const c = E.e.comments && E.e.comments[E.step];
    if (E.step >= E.e.moves.length) return eLessonEnd(c), true;
    eFeedback('good', `<p><strong>Richtig.</strong> ${c ? esc(c) : ''}</p>`);
    E.busy = true;
    setTimeout(() => {
      E.busy = false;
      const rep = E.game.move(E.e.moves[E.step]); E.step++;
      E.board.set(E.game, rep); eMovesList();
      const c2 = E.e.comments && E.e.comments[E.step];
      if (E.step >= E.e.moves.length) return eLessonEnd(c2);
      $('#px-e-feedback').insertAdjacentHTML('beforeend', `<p>Antwort: <span class="mv">${esc(toGerman(rep.san))}</span>${c2 ? ' – ' + esc(c2) : ''}. Du bist am Zug.</p>`);
    }, 700);
    return true;
  }
  function eLessonEnd(c) {
    E.over = true; E.board.interactive = false; $('#px-e-hint').disabled = true;
    const s = P.endgames[E.e.id] || (P.endgames[E.e.id] = { done: false, tries: 0, clean: false });
    s.tries++; s.done = true; s.last = Date.now(); if (!E.errors && !E.helped) s.clean = true;
    save(); C.markDay();
    const r = $('#px-e-result'); r.hidden = false;
    r.innerHTML = `<p><strong>Lehrstellung abgeschlossen${E.errors ? ` (${E.errors} Fehlversuch${E.errors === 1 ? '' : 'e'})` : ' – fehlerfrei'}!</strong></p>${c ? `<p>${esc(c)}</p>` : ''}${E.e.explain ? `<p>${esc(E.e.explain)}</p>` : ''}
      <div class="row"><button type="button" class="btn primary" id="px-e-again">Noch einmal</button><button type="button" class="btn" id="px-e-list-back">Alle Endspiele</button></div>`;
    eFeedback('good', '<p>Gut gemacht.</p>');
  }

  /* =================== Heute & Statistik =================== */
  function renderTodayExtras() {
    const el = $('#today-plus'); if (!el) return;
    const d = dailyItem();
    const due = dueItems().length;
    const st = streak();
    el.innerHTML = `<h2 class="label">Rätsel, Taktik und Endspiele</h2>
      <div class="px-today">
        <div class="px-daily${P.daily.done ? ' done' : ''}">
          <span class="label">Tagesrätsel</span>
          <strong>${d ? esc(d.title || motifName(d.motif) || 'Rätsel') : 'Kein Rätsel verfügbar'}</strong>
          <span class="help">${d ? 'Schwierigkeit ' + d.rating + (P.daily.done ? (P.daily.ok ? ' · gelöst ✓' : ' · erledigt') : '') : ''}</span>
          <button type="button" class="btn ${P.daily.done ? '' : 'primary'}" id="today-daily" ${d ? '' : 'disabled'}>${P.daily.done ? 'Nochmal ansehen' : 'Tagesrätsel lösen'}</button>
        </div>
        <div class="totals px-mini">
          <div class="total"><span class="n">${P.rating}</span><span class="t">Rätsel-Wertung</span></div>
          <div class="total"><span class="n">${due}</span><span class="t">Wiederholungen fällig</span></div>
          <div class="total"><span class="n">${st.cur}</span><span class="t">Tag${st.cur === 1 ? '' : 'e'} in Folge geübt</span></div>
        </div>
      </div>
      <div class="row"><button type="button" class="btn" id="today-raetsel">Rätsel lösen</button>${due ? `<button type="button" class="btn" id="today-review">Fehler wiederholen (${due})</button>` : ''}<button type="button" class="btn" id="today-taktik">Taktik üben</button><button type="button" class="btn" id="today-end">Endspiele</button></div>`;
  }
  function sparkline(hist) {
    const pts = [{ r: START_RATING }].concat(hist).slice(-60);
    if (pts.length < 2) return '<p class="help">Sobald du gewertete Rätsel löst, erscheint hier dein Wertungsverlauf.</p>';
    const w = 600, h = 140, pad = 24;
    const rs = pts.map(p => p.r), lo = Math.min(...rs) - 20, hi = Math.max(...rs) + 20;
    const x = i => pad + i * (w - 2 * pad) / (pts.length - 1), y = r => h - pad - (r - lo) * (h - 2 * pad) / (hi - lo);
    const d = pts.map((p, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(p.r).toFixed(1)).join(' ');
    return `<svg class="px-spark" viewBox="0 0 ${w} ${h}" role="img" aria-label="Wertungsverlauf von ${rs[0]} auf ${rs[rs.length - 1]}">
      <line x1="${pad}" x2="${w - pad}" y1="${y(START_RATING).toFixed(1)}" y2="${y(START_RATING).toFixed(1)}" class="base"/>
      <path d="${d}" class="ln"/><circle cx="${x(pts.length - 1).toFixed(1)}" cy="${y(rs[rs.length - 1]).toFixed(1)}" r="5" class="dot"/>
      <text x="${pad}" y="14" class="tx">${Math.round(hi - 20)}</text><text x="${pad}" y="${h - 6}" class="tx">${Math.round(lo + 20)}</text>
      <text x="${w - pad}" y="14" class="tx" text-anchor="end">jetzt ${rs[rs.length - 1]}</text></svg>`;
  }
  function renderStatsExtras() {
    const el = $('#st-plus'); if (!el) return;
    const st = streak();
    const tried = ITEMS.filter(i => P.items[i.id]);
    const first = tried.filter(i => P.items[i.id].first).length;
    const ends = ENDS.filter(e => P.endgames[e.id] && P.endgames[e.id].done).length;
    let html = `<div><h2 class="label">Rätsel, Taktik und Endspiele</h2><div class="totals">
      <div class="total"><span class="n">${P.rating}</span><span class="t">Rätsel-Wertung (Start ${START_RATING})</span></div>
      <div class="total"><span class="n">${tried.length ? Math.round(first / tried.length * 100) + ' %' : '–'}</span><span class="t">im ersten Versuch gelöst (${first} von ${tried.length})</span></div>
      <div class="total"><span class="n">${st.cur}</span><span class="t">Übungstage in Folge (Rekord ${st.best}, insgesamt ${st.total})</span></div>
      <div class="total"><span class="n">${ends}/${ENDS.length}</span><span class="t">Endspiele geschafft</span></div></div></div>
      <div><h2 class="label">Wertungsverlauf</h2><div class="px-chart">${sparkline(P.history)}</div></div>`;
    const rows = MOTIFS.concat(Object.keys(P.motifs).filter(k => !MOTIFS.some(m => m.id === k)).map(k => ({ id: k, name: motifName(k) })))
      .filter(m => P.motifs[m.id] || tacticsOf(m.id).length);
    html += `<div><h2 class="label">Trefferquote pro Motiv</h2><div class="st-table">` + rows.map(m => {
      const ms = P.motifs[m.id];
      const pct = ms && ms.total ? Math.round(ms.ok / ms.total * 100) : null;
      return `<div class="st-row"><div class="nm">${esc(m.name)}<small>${ms ? ms.total + ' Versuch' + (ms.total === 1 ? '' : 'e') : 'noch nicht geübt'}</small></div>
        <div><div class="st-bar" role="img" aria-label="Trefferquote ${pct === null ? 'keine' : pct + ' Prozent'}"><span style="width:${pct || 0}%"></span></div></div>
        <div class="pct">${pct === null ? '–' : pct + ' %'}<small>Treffer</small></div></div>`;
    }).join('') + '</div></div>';
    el.innerHTML = html;
  }

  /* =================== Import =================== */
  const KNOWN_MOTIFS = () => new Set(MOTIFS.map(m => m.id).concat(Object.keys(MOTIF_NAMES)));
  function checkItem(p, where, motifIds, needMotif) {
    if (!p || typeof p !== 'object') return where + ': kein gültiger Eintrag.';
    if (typeof p.id !== 'string' || !p.id) return where + ': „id“ fehlt.';
    if (typeof p.fen !== 'string') return where + ': „fen“ fehlt.';
    if (!Array.isArray(p.moves) || !p.moves.length || p.moves.length % 2 === 0) return where + ': „moves“ muss eine ungerade Anzahl Züge haben (der letzte Zug ist deiner).';
    let g; try { g = new Chess(p.fen); } catch (e) { return where + ': FEN nicht lesbar.'; }
    if (g.kingSq('w') < 0 || g.kingSq('b') < 0) return where + ': Beide Könige müssen auf dem Brett stehen.';
    for (let i = 0; i < p.moves.length; i++) if (!g.move(p.moves[i])) return where + `: Zug ${i + 1} („${p.moves[i]}“) ist nicht legal.`;
    if (needMotif && !p.motif) return where + ': „motif“ fehlt.';
    if (p.motif && !motifIds.has(p.motif)) return where + `: unbekanntes Motiv „${p.motif}“.`;
    if (p.rating !== undefined && (typeof p.rating !== 'number' || p.rating < 300 || p.rating > 3000)) return where + ': „rating“ muss zwischen 300 und 3000 liegen.';
    return null;
  }
  function checkEnd(e, where) {
    if (!e || typeof e.id !== 'string' || !e.name || typeof e.fen !== 'string') return where + ': „id“, „name“ und „fen“ sind Pflicht.';
    if (!['spielen', 'lehrzug'].includes(e.type)) return where + ': „type“ muss „spielen“ oder „lehrzug“ sein.';
    if (!['gewinn', 'remis'].includes(e.goal)) return where + ': „goal“ muss „gewinn“ oder „remis“ sein.';
    let g; try { g = new Chess(e.fen); } catch (x) { return where + ': FEN nicht lesbar.'; }
    if (e.type === 'spielen' && !TB.classify(g.board)) return where + ': „spielen“ geht nur mit König + Dame, Turm oder Bauer gegen König.';
    if (e.type === 'lehrzug') {
      if (!Array.isArray(e.moves) || !e.moves.length) return where + ': „lehrzug“ braucht „moves“.';
      for (let i = 0; i < e.moves.length; i++) if (!g.move(e.moves[i])) return where + `: Zug ${i + 1} („${e.moves[i]}“) ist nicht legal.`;
    }
    return null;
  }
  const isExerciseFile = d => d && typeof d === 'object' && (d.format === 'eroeffnungstrainer-uebungen' || Array.isArray(d.puzzles) || Array.isArray(d.tactics) || Array.isArray(d.endgames) || Array.isArray(d.motifs));
  function importData(d) {
    const errors = [];
    const key = (typeof d.name === 'string' && d.name.trim()) ? d.name.trim().slice(0, 80) : 'Import ' + new Date().toLocaleDateString('de-AT');
    const old = PACKS.find(p => p.key === key);
    const otherIds = new Set(BUILT.puzzles.concat(BUILT.tactics, BUILT.endgames).map(x => x.id));
    PACKS.filter(p => p.key !== key).forEach(p => (p.puzzles || []).concat(p.tactics || [], p.endgames || []).forEach(x => otherIds.add(x.id)));
    const motifs = [];
    (Array.isArray(d.motifs) ? d.motifs : []).forEach((m, i) => {
      if (!m || typeof m.id !== 'string' || !m.name || !m.explain) { errors.push(`Motiv ${i + 1}: „id“, „name“ und „explain“ sind Pflicht.`); return; }
      if (BUILT.motifs.some(b => b.id === m.id)) return; // eingebautes Motiv: nicht ersetzen
      motifs.push({ id: m.id, name: String(m.name).slice(0, 60), explain: String(m.explain), example: m.example && typeof m.example.fen === 'string' && Array.isArray(m.example.moves) ? m.example : undefined });
    });
    const motifIds = new Set(Array.from(KNOWN_MOTIFS()).concat(motifs.map(m => m.id)));
    const take = (list, label, needMotif, isEnd) => {
      const out = [];
      (Array.isArray(list) ? list : []).forEach((p, i) => {
        const where = `${label} ${i + 1}${p && p.id ? ' (' + p.id + ')' : ''}`;
        const err = isEnd ? checkEnd(p, where) : checkItem(p, where, motifIds, needMotif);
        if (err) { errors.push(err); return; }
        if (otherIds.has(p.id) || out.some(x => x.id === p.id)) { errors.push(`${where}: Die id gibt es schon. Bitte eine eindeutige id verwenden.`); return; }
        const clean = isEnd ? { id: p.id, name: String(p.name).slice(0, 80), group: p.group ? String(p.group).slice(0, 60) : 'Importiert', stufe: p.stufe, type: p.type, goal: p.goal, fen: p.fen, intro: p.intro || '', moves: p.moves, comments: p.comments || {}, explain: p.explain || '' }
          : { id: p.id, fen: p.fen, moves: p.moves.slice(), rating: typeof p.rating === 'number' ? Math.round(p.rating) : undefined, motif: p.motif, title: p.title ? String(p.title).slice(0, 80) : '', hint: p.hint || '', explain: p.explain || '', alt: Array.isArray(p.alt) ? p.alt.slice(0, 6) : undefined, last: typeof p.last === 'string' ? p.last.slice(0, 4) : undefined };
        out.push(clean);
      });
      return out;
    };
    const pack = { key, imported: Date.now(), motifs, puzzles: take(d.puzzles, 'Rätsel', false), tactics: take(d.tactics, 'Taktik', true), endgames: take(d.endgames, 'Endspiel', false, true) };
    const n = pack.puzzles.length + pack.tactics.length + pack.endgames.length + pack.motifs.length;
    if (n) { if (old) PACKS[PACKS.indexOf(old)] = pack; else PACKS.push(pack); savePacks(); index(); }
    return { key, replaced: !!old, puzzles: pack.puzzles.length, tactics: pack.tactics.length, endgames: pack.endgames.length, motifs: pack.motifs.length, errors };
  }
  function importMessage(r) {
    const parts = [];
    if (r.puzzles) parts.push(`${r.puzzles} Rätsel`);
    if (r.tactics) parts.push(`${r.tactics} Taktik-Übung${r.tactics === 1 ? '' : 'en'}`);
    if (r.motifs) parts.push(`${r.motifs} neue${r.motifs === 1 ? 's' : ''} Motiv${r.motifs === 1 ? '' : 'e'}`);
    if (r.endgames) parts.push(`${r.endgames} Endspiel${r.endgames === 1 ? '' : 'e'}`);
    let html = parts.length ? `<p><strong>Importiert: ${parts.join(', ')}</strong> (Paket „${esc(r.key)}“${r.replaced ? ', ältere Version ersetzt' : ''}).</p>` : '<p><strong>Nichts importiert.</strong></p>';
    if (r.errors.length) html += `<p>${r.errors.length} Eintr${r.errors.length === 1 ? 'ag wurde' : 'äge wurden'} übersprungen:</p><ul>${r.errors.slice(0, 12).map(e => `<li>${esc(e)}</li>`).join('')}</ul>`;
    return { html, ok: parts.length > 0 };
  }
  function renderPacks() {
    const el = $('#cu-packs'); if (!el) return;
    if (!PACKS.length) { el.innerHTML = ''; return; }
    el.innerHTML = `<h2 class="label">Importierte Übungen</h2><div class="st-table">` + PACKS.map((p, i) => `<div class="st-row px-pack"><div class="nm">${esc(p.key)}<small>importiert am ${new Date(p.imported).toLocaleDateString('de-AT')}</small></div>
      <div class="lbl">${[p.puzzles.length && p.puzzles.length + ' Rätsel', p.tactics.length && p.tactics.length + ' Taktik', p.endgames.length && p.endgames.length + ' Endspiele', p.motifs.length && p.motifs.length + ' Motive'].filter(Boolean).join(' · ')}</div>
      <div class="pct">${C.confirmPack === i ? `<button type="button" class="btn danger small" data-pack-del-yes="${i}">Löschen</button> <button type="button" class="btn small" data-pack-del-no>Nein</button>` : `<button type="button" class="btn small" data-pack-del="${i}">Entfernen</button>`}</div></div>`).join('') + '</div>';
  }
  function deletePack(i) { PACKS.splice(i, 1); savePacks(); index(); C.confirmPack = null; renderPacks(); }

  /* =================== Anbindung =================== */
  function show(view) {
    if (view === 'raetsel') { renderRaetsel(); C.showView('view-raetsel'); }
    if (view === 'taktik') { renderTaktik(); C.showView('view-taktik'); }
    if (view === 'endspiele') { renderEndspiele(); C.showView('view-endspiele'); }
  }
  function bind() {
    $('#px-r-start').addEventListener('click', startRaetsel);
    $('#px-r-review').addEventListener('click', startReview);
    $('#px-r-daily').addEventListener('click', startDaily);
    $('#px-r-import').addEventListener('click', () => C.openImport());
    $('#px-t-import').addEventListener('click', () => C.openImport());
    $('#px-e-import').addEventListener('click', () => C.openImport());
    $('#px-u-back').addEventListener('click', () => { const m = U.mode; C.goTab(m === 'tages' ? 'heute' : m === 'taktik' ? 'taktik' : 'raetsel'); if (m === 'taktik' && U.motif) openMotif(U.motif); });
    $('#px-u-hint').addEventListener('click', uHint);
    $('#px-u-solve').addEventListener('click', uSolve);
    $('#px-u-flip').addEventListener('click', () => U.board && U.board.flip());
    $('#px-u-result').addEventListener('click', e => { if (e.target.id === 'px-u-next') uNext(); if (e.target.id === 'px-u-again') startItem(U.item, U.mode === 'raetsel' ? 'raetsel' : U.mode, false); });
    $('#px-t-list').addEventListener('click', e => { const c = e.target.closest('[data-motif]'); if (c) openMotif(c.dataset.motif); });
    $('#px-tm-back').addEventListener('click', () => C.goTab('taktik'));
    $('#px-tm-first').addEventListener('click', () => tmGo(0));
    $('#px-tm-prev').addEventListener('click', () => tmGo(TM.ply - 1));
    $('#px-tm-next').addEventListener('click', () => tmGo(TM.ply + 1));
    $('#px-tm-go').addEventListener('click', () => { const it = nextTactic(TM.motif.id); if (it) { U.motif = TM.motif.id; startItem(it, 'taktik', false); } });
    $('#px-e-list').addEventListener('click', e => { const c = e.target.closest('[data-end]'); if (c) openEnd(c.dataset.end); });
    $('#px-e-back').addEventListener('click', () => C.goTab('endspiele'));
    $('#px-e-undo').addEventListener('click', eUndo);
    $('#px-e-restart').addEventListener('click', () => openEnd(E.e.id, E.startFen));
    $('#px-e-hint').addEventListener('click', eHint);
    $('#px-e-random').addEventListener('click', eRandom);
    $('#px-e-flip').addEventListener('click', () => E.board && E.board.flip());
    $('#px-e-eval').addEventListener('change', e => { E.showEval = e.target.checked; store.set('et-e-eval', E.showEval); eStatus(); });
    $('#px-e-result').addEventListener('click', e => { if (e.target.id === 'px-e-again') openEnd(E.e.id, E.startFen); if (e.target.id === 'px-e-list-back') C.goTab('endspiele'); });
    $('#today-plus').addEventListener('click', e => {
      if (e.target.id === 'today-daily') startDaily();
      if (e.target.id === 'today-raetsel') C.goTab('raetsel');
      if (e.target.id === 'today-review') startReview();
      if (e.target.id === 'today-taktik') C.goTab('taktik');
      if (e.target.id === 'today-end') C.goTab('endspiele');
    });
    $('#cu-packs').addEventListener('click', e => {
      const t = e.target;
      if (t.dataset.packDel !== undefined) { C.confirmPack = +t.dataset.packDel; renderPacks(); }
      if (t.dataset.packDelYes !== undefined) deletePack(+t.dataset.packDelYes);
      if (t.hasAttribute('data-pack-del-no')) { C.confirmPack = null; renderPacks(); }
    });
    document.addEventListener('keydown', e => {
      if (/input|select|textarea/i.test(e.target.tagName) || $('#view-taktik-motiv').hidden) return;
      if (e.key === 'ArrowRight') { tmGo(TM.ply + 1); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { tmGo(TM.ply - 1); e.preventDefault(); }
    });
  }

  return {
    init(data) {
      BUILT = { motifs: data.motifs || [], puzzles: data.puzzles || [], tactics: data.tactics || [], endgames: data.endgames || [] };
      index(); bind();
    },
    show, renderTodayExtras, renderStatsExtras, renderPacks,
    isExerciseFile, importText(text) { return importMessage(importData(JSON.parse(text))); }, importData: d => importMessage(importData(d)),
    exportState: () => ({ progress: P, packs: PACKS }),
    importState(s) { if (!s || typeof s !== 'object') return 0; if (s.progress) { P = normProg(s.progress); save(); } if (Array.isArray(s.packs)) { PACKS = s.packs.filter(k => k && typeof k.key === 'string'); savePacks(); } index(); return PACKS.length; },
    reset() { P = normProg({}); save(); },
    stop() { U.finished = true; E.over = true; },
    /* für Tests */
    _state: () => ({ rating: P.rating, rated: P.rated, items: Object.keys(P.items).length, srs: P.srs, daily: P.daily, total: ITEMS.length, ends: ENDS.length, motifs: MOTIFS.length, packs: PACKS.length, cur: U.item && { id: U.item.id, step: U.step, finished: U.finished, moves: U.item.moves, fen: U.game && U.game.fen() }, end: E.e && { id: E.e.id, over: E.over, fen: E.game && E.game.fen(), turn: E.game && E.game.turn, user: E.user } }),
    _solveCurrent() { /* nur für Tests: spielt die Lösung korrekt */ const it = U.item; while (!U.finished && U.step < it.moves.length) { if (U.busy) return false; const m = U.game.moves().find(x => cleanSan(x.san) === cleanSan(it.moves[U.step])); uTry(m); } return true; },
    _wrongCurrent() { const it = U.item; const m = U.game.moves().find(x => cleanSan(x.san) !== cleanSan(it.moves[U.step])); if (m) uTry(m); },
    _setRating(r) { P.rating = r; save(); },
    _endPlay(san) { const m = E.game.moves().find(x => cleanSan(x.san) === cleanSan(san)); if (!m || E.busy || E.over) return false; return E.e.type === 'spielen' ? ePlay(m) : eLesson(m); },
    _endBest() { const b = TB.bestMove(E.game); return b ? E.game.moves().find(x => x.from === b.move.from && x.to === b.move.to && x.promotion === b.move.promotion).san : null; }
  };
};
