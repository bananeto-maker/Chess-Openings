/* Endspiel-Datenbank für drei Steine: König + Dame / Turm / Bauer gegen König.
   Wird bei Bedarf im Gerät berechnet (kein Internet, keine Engine) und liefert
   für jede Stellung das exakte Ergebnis: Gewinn in n Halbzügen oder Remis. */
(function (root) {
  'use strict';
  const DRAW = 255, ILLEGAL = 254;
  const N = 64 * 64 * 64;
  const f = s => s & 7, r = s => s >> 3;
  const KADJ = [];
  for (let s = 0; s < 64; s++) {
    const l = [];
    for (let df = -1; df <= 1; df++) for (let dr = -1; dr <= 1; dr++) {
      if (!df && !dr) continue;
      const ff = f(s) + df, rr = r(s) + dr;
      if (ff >= 0 && ff < 8 && rr >= 0 && rr < 8) l.push(rr * 8 + ff);
    }
    KADJ.push(l);
  }
  const adj = (a, b) => Math.abs(f(a) - f(b)) <= 1 && Math.abs(r(a) - r(b)) <= 1;
  const DIRS = { Q: [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]], R: [[1, 0], [-1, 0], [0, 1], [0, -1]] };
  const idx = (wk, bk, x) => (wk * 64 + bk) * 64 + x;

  /* Greift die weiße Figur t auf x das Feld s an? (blockiert nur durch den weißen König) */
  function attacks(t, x, s, wk) {
    if (x === s) return false;
    if (t === 'P') return r(s) === r(x) + 1 && Math.abs(f(s) - f(x)) === 1;
    const df = Math.sign(f(s) - f(x)), dr = Math.sign(r(s) - r(x));
    const straight = f(s) === f(x) || r(s) === r(x);
    const diag = Math.abs(f(s) - f(x)) === Math.abs(r(s) - r(x));
    if (!(straight || (t === 'Q' && diag))) return false;
    let ff = f(x) + df, rr = r(x) + dr;
    while (ff !== f(s) || rr !== r(s)) { if (rr * 8 + ff === wk) return false; ff += df; rr += dr; }
    return true;
  }

  function whiteMoves(t, wk, bk, x, out) {
    out.length = 0;
    for (const s of KADJ[wk]) if (s !== x && !adj(s, bk)) out.push({ k: 1, wk: s, x, promo: null });
    if (t === 'P') {
      const one = x + 8;
      if (one !== wk && one !== bk) {
        if (r(one) === 7) { out.push({ wk, x: one, promo: 'Q' }); out.push({ wk, x: one, promo: 'R' }); }
        else {
          out.push({ wk, x: one, promo: null });
          const two = x + 16;
          if (r(x) === 1 && two !== wk && two !== bk) out.push({ wk, x: two, promo: null });
        }
      }
    } else {
      for (const [df, dr] of DIRS[t]) {
        let ff = f(x) + df, rr = r(x) + dr;
        while (ff >= 0 && ff < 8 && rr >= 0 && rr < 8) {
          const s = rr * 8 + ff;
          if (s === wk || s === bk) break;
          out.push({ wk, x: s, promo: null });
          ff += df; rr += dr;
        }
      }
    }
    return out;
  }
  /* Züge des schwarzen Königs: Liste von Feldern; capture = schlägt die Figur (dann Remis) */
  function blackMoves(t, wk, bk, x, out) {
    out.length = 0;
    for (const s of KADJ[bk]) {
      if (s === wk || adj(s, wk)) continue;
      if (s === x) { out.push({ bk: s, capture: true }); continue; }
      if (attacks(t, x, s, wk)) continue;
      out.push({ bk: s, capture: false });
    }
    return out;
  }
  function legalPos(t, wk, bk, x, wtm) {
    if (wk === bk || wk === x || bk === x || adj(wk, bk)) return false;
    if (t === 'P' && (r(x) === 0 || r(x) === 7)) return false;
    if (wtm && attacks(t, x, bk, wk)) return false;
    return true;
  }

  const cache = {};
  function build(t) {
    if (cache[t]) return cache[t];
    const sub = t === 'P' ? { Q: build('Q'), R: build('R') } : null;
    const W = new Uint8Array(N).fill(DRAW), B = new Uint8Array(N).fill(DRAW);
    const wm = [], bm = [];
    for (let wk = 0; wk < 64; wk++) for (let bk = 0; bk < 64; bk++) for (let x = 0; x < 64; x++) {
      const i = idx(wk, bk, x);
      if (!legalPos(t, wk, bk, x, true)) W[i] = ILLEGAL;
      if (!legalPos(t, wk, bk, x, false)) { B[i] = ILLEGAL; continue; }
      if (!blackMoves(t, wk, bk, x, bm).length && attacks(t, x, bk, wk)) B[i] = 0;
    }
    let maxPromo = 0;
    if (sub) for (const k of ['Q', 'R']) for (let i = 0; i < N; i++) if (sub[k].B[i] < ILLEGAL) maxPromo = Math.max(maxPromo, sub[k].B[i]);
    let empty = 0;
    for (let n = 1; n < 250; n++) {
      let marked = 0;
      if (n % 2) {
        for (let wk = 0; wk < 64; wk++) for (let bk = 0; bk < 64; bk++) for (let x = 0; x < 64; x++) {
          const i = idx(wk, bk, x);
          if (W[i] !== DRAW) continue;
          for (const m of whiteMoves(t, wk, bk, x, wm)) {
            const v = m.promo ? sub[m.promo].B[idx(m.wk, bk, m.x)] : B[idx(m.wk, bk, m.x)];
            if (v === n - 1) { W[i] = n; marked++; break; }
          }
        }
      } else {
        for (let wk = 0; wk < 64; wk++) for (let bk = 0; bk < 64; bk++) for (let x = 0; x < 64; x++) {
          const i = idx(wk, bk, x);
          if (B[i] !== DRAW) continue;
          const ms = blackMoves(t, wk, bk, x, bm);
          if (!ms.length) continue;
          let ok = true;
          for (const m of ms) { if (m.capture) { ok = false; break; } const v = W[idx(wk, m.bk, x)]; if (v >= ILLEGAL || v > n - 1) { ok = false; break; } }
          if (ok) { B[i] = n; marked++; }
        }
      }
      empty = marked ? 0 : empty + 1;
      if (empty >= 2 && n > maxPromo + 2) break;
    }
    return (cache[t] = { t, W, B, sub });
  }

  /* ---------- Anbindung an Stellungen (Brett-Array wie in chess-core) ---------- */
  /* Liefert {t, strong:'w'|'b', wk, bk, x} oder null, wenn keine 3-Steine-Stellung */
  function classify(board) {
    const pcs = [];
    for (let s = 0; s < 64; s++) if (board[s]) pcs.push([s, board[s]]);
    if (pcs.length !== 3) return null;
    const extra = pcs.find(([, p]) => p.toUpperCase() !== 'K');
    if (!extra || !/[QRP]/i.test(extra[1])) return null;
    const strong = extra[1] === extra[1].toUpperCase() ? 'w' : 'b';
    const K = pcs.find(([, p]) => p === 'K')[0], k = pcs.find(([, p]) => p === 'k')[0];
    // Schwarz stark: Brett vertikal spiegeln, damit die Datenbank immer „Weiß ist stark“ sieht
    const m = s => strong === 'w' ? s : (7 - r(s)) * 8 + f(s);
    return { t: extra[1].toUpperCase(), strong, wk: m(strong === 'w' ? K : k), bk: m(strong === 'w' ? k : K), x: m(extra[0]) };
  }
  /* Bewertung aus Sicht der Seite am Zug: {result:'win'|'loss'|'draw', plies} */
  function probe(board, turn) {
    const c = classify(board);
    if (!c) return null;
    const tb = build(c.t);
    const strongToMove = turn === c.strong;
    const v = strongToMove ? tb.W[idx(c.wk, c.bk, c.x)] : tb.B[idx(c.wk, c.bk, c.x)];
    if (v >= ILLEGAL) return { result: 'draw', plies: 0, illegal: v === ILLEGAL };
    return { result: strongToMove ? 'win' : 'loss', plies: v };
  }
  /* Bester Zug für die Seite am Zug aus einer Liste legaler Züge (chess-core Chess-Objekt) */
  function bestMove(game) {
    const me = probe(game.board, game.turn);
    if (!me) return null;
    const scored = [];
    for (const m of game.moves()) {
      game._make(m);
      const after = probe(game.board, game.turn);
      const mate = !game.moves().length && game.inCheck();
      game.undo();
      let score;
      if (mate) score = 10000;
      else if (!after) score = 0;  // sollte nicht vorkommen
      else if (after.result === 'loss') score = 5000 - after.plies;      // Gegner verliert: schnell gewinnen
      else if (after.result === 'draw') score = 0;
      else score = -5000 + after.plies;                                    // Gegner gewinnt: so lange wie möglich wehren
      scored.push({ m, score });
    }
    scored.sort((a, b) => b.score - a.score);
    const top = scored.filter(s => s.score === scored[0].score);
    return { move: top[Math.floor(Math.random() * top.length)].m, eval: me };
  }
  const api = { build, probe, bestMove, classify, DRAW, ILLEGAL };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.EndgameTB = api;
})(typeof self !== 'undefined' ? self : this);
