  let LANG = (() => { const s = lsGet('crowth:lang'); if (s && Object.prototype.hasOwnProperty.call(I18N, s)) return s; const m = /^(de|fr|es)\b/i.exec(navigator.language || ''); return m ? m[1].toLowerCase() : 'en'; })();
  const t = (k, v) => { const s = (I18N[LANG][k] != null ? I18N[LANG][k] : I18N.en[k] != null ? I18N.en[k] : I18N.de[k]) || k; return v ? s.replace(/\{(\w+)\}(\.?)/g, (m, x, dot) => { if (!Object.prototype.hasOwnProperty.call(v, x)) return m; const y = String(v[x]); return y + (dot && /\.$/.test(y) ? '' : dot); }) : s; };

  /* ---------- Zahlen und Daten (alle Zeiten UTC, wie im Spiel) ---------- */
  const NB = ' ';
  const dec = (s) => (LANG !== 'en' ? s.replace('.', ',') : s);
  const NLOC = { de: 'de-DE', en: 'en-US', fr: 'fr-FR', es: 'es-ES' }, DLOC = { de: 'de-DE', en: 'en-GB', fr: 'fr-FR', es: 'es-ES' };
  // compact: 12.4M, 382M, 5.32K (as on the sibling pages)
  const fmtC = (n) => { const a = Math.abs(n), r = (v, u) => dec(v >= 99.95 ? v.toFixed(0) : v >= 9.995 ? v.toFixed(1) : v.toFixed(2)) + u;
    return a >= 999.5e9 ? r(a / 1e12, 'T') : a >= 999.5e6 ? r(a / 1e9, 'B') : a >= 999.5e3 ? r(a / 1e6, 'M') : a >= 999.5 ? r(a / 1e3, 'K') : String(Math.round(a)); };
  // axis ticks: 1K, 2M, 500M (trailing zeros dropped)
  const fmtF = (n) => Math.round(n).toLocaleString(NLOC[LANG], { useGrouping: 'always' }).replace(/ /g, NB);
  const DTF = {};
  const dtf = (k, o) => { const key = LANG + k; if (!DTF[key]) DTF[key] = new Intl.DateTimeFormat(DLOC[LANG], Object.assign({ timeZone: 'UTC' }, o)); return DTF[key]; };
  const fmtStamp = (ms) => (ms ? dtf('y', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(ms)) + ', ' + dtf('t', { hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(ms)) + ' UTC' : '–');
  const fmtDay = (ms) => dtf('y', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(ms));
  const ago = (ms) => { const m = Math.round(ms / 60000); if (m < 2) return t('now'); if (m < 90) return t('agoM', { n: m }); const h = Math.round(m / 60); if (h < 36) return t('agoH', { n: h }); const d = Math.round(h / 24); return d === 1 ? t('agoD1') : t('agoD', { n: d }); };
  const parseIso = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?Z$/.exec(str(s)); if (!m) return NaN; const ms = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0)); return new Date(ms).getUTCDate() === +m[3] && +m[4] < 24 && +m[5] < 60 ? ms : NaN; };
  const isoT = (ms) => (Number.isFinite(ms) ? new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z').replace(/:00Z$/, 'Z') : '');
  const cleanName = (n) => { let s = String(n == null ? '' : n).replace(/[\u0000-\u001f\u007f‎‏‪-‮⁦-⁩]/g, '').trim(); if (/^'[=+\-@#]/.test(s)) s = s.slice(1); if (/^lord\d{5,}$/i.test(s)) s = s.slice(0, 4) + '•••'; return s.slice(0, 64); };
  const pctl = (v, q) => { const p = q * (v.length - 1), i = Math.floor(p); return i + 1 < v.length ? v[i] + (v[i + 1] - v[i]) * (p - i) : v[i]; };
  const sgn = (n) => (n > 0 ? '+' : n < 0 ? '−' : '±');
  // change in per cent: +30.6 %  /  −12 %  /  +999+ %
  const fmtD = (r) => { const p = r * 100, a = Math.abs(p); if (a < 0.05) return '0' + (LANG === 'en' ? '%' : NB + '%'); const pc = LANG === 'en' ? '%' : NB + '%'; if (a >= 1000) return '\u00d7' + dec((r + 1).toFixed(0)); return sgn(p) + dec(a >= 100 ? a.toFixed(0) : a.toFixed(1)) + pc; };
  // the change as a small chip: arrow, sign and colour (never colour alone)
  const dl = (cur, prev) => { if (!(prev > 0) || !(cur > 0)) return ''; const r = (cur - prev) / prev, c = r > 0.0005 ? 'up' : r < -0.0005 ? 'dn' : 'eq'; return '<span class="sc-dl ' + c + '">' + (c === 'up' ? '↑' : c === 'dn' ? '↓' : '→') + '\u202f' + fmtD(r).replace(/^[+−±]/, '') + '</span>'; };
  const MEDAL = ['🥇', '🥈', '🥉'];

  /* ---------- Profilbilder (eingebettet, nach Namen; wer keins hat, bekommt den Anfangsbuchstaben) ---------- */
  let AVD = null; const AVU = [];
  function avData() {
    if (AVD) return AVD;
    const n0 = document.getElementById('crowthAvatars');
    if (!n0 && document.readyState === 'loading') return { n: {}, img: [], pending: true };
    try { const o = n0 ? JSON.parse(n0.textContent) : null; AVD = o && o.n && typeof o.n === 'object' && Array.isArray(o.img) ? o : null; } catch (e) { AVD = null; }
    if (!AVD) AVD = { n: {}, img: [] };
    return AVD;
  }
  function avUrl(i) {
    if (AVU[i]) return AVU[i];
    const d = avData(), b = d.img[i], ty = /^image\/(png|jpeg|webp|gif)$/.test(d.type) ? d.type : 'image/webp';
    if (typeof b !== 'string' || !b) return '';
    let u = 'data:' + ty + ';base64,' + b;
    try { const bin = atob(b), a = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) a[k] = bin.charCodeAt(k); u = URL.createObjectURL(new Blob([a], { type: ty })); } catch (e) { /* bleibt data: */ }
    return (AVU[i] = u);
  }
  const AV_ALIAS = { gotmo: 'mogit' };   // umbenannt: das Bild liegt noch unter dem früheren Namen
  const avSrc = (p) => { const d = avData(); let k = flat(p.name); if (!Object.prototype.hasOwnProperty.call(d.n, k) && AV_ALIAS[k]) k = AV_ALIAS[k]; return Object.prototype.hasOwnProperty.call(d.n, k) ? avUrl(d.n[k]) : ''; };
  function av(p, px, cls) {
    const u = avSrc(p), st = 'width:' + px + 'px;height:' + px + 'px';
    const ini = (Array.from(p.name.replace(/^[^\p{L}\p{N}]+/u, ''))[0] || Array.from(p.name)[0] || '?').toUpperCase();
    if (u) return '<img class="gw-av ' + (cls || '') + '" src="' + u + '" alt="" width="' + px + '" height="' + px + '" style="' + st + '" decoding="async" draggable="false" data-i="' + esc(ini) + '">';
    return '<span class="gw-av ini ' + (cls || '') + '" style="' + st + ';font-size:' + Math.round(px * 0.45) + 'px" aria-hidden="true">' + esc(ini) + '</span>';
  }

  document.addEventListener('error', (ev) => {
    const im = ev.target; if (!im || im.tagName !== 'IMG' || !im.classList.contains('gw-av')) return;
    const px = im.width || 28;
    im.outerHTML = '<span class="' + im.className.replace(/\s+/g, ' ').trim().replace('gw-av', 'gw-av ini') + '" style="width:' + px + 'px;height:' + px + 'px;font-size:' + Math.round(px * 0.45) + 'px" aria-hidden="true">' + esc(im.getAttribute('data-i') || '?') + '</span>';
  }, true);

  /* ---------- Datenmodell ----------
     Datei scorecard.json: { scorecard:2, lastUpdated:"…Z", alliance, source, note,
       seasons:[{ season:25, updated:"…Z", players:[{name, left?:true, ps?:"later"|"none",
         brawl:{d:[6 Tage], t:Gesamt, l:Zyklus davor}, mob:{t,l}, gov:{t,l}, officer:{d:[4 Ausgaben],t,l}, armament:{…}, allout:{d:[2 Ausgaben],t,l}}] }] }.
     Je Season optional ev:{officer:["2026-11-11",…], armament:[…], allout:[…]} = Datum der erfassten Ausgaben (d folgt dieser Reihenfolge).
     Je Season optional kg:{gov:[m], officer:[m je Ausgabe], …} = Median der 100 Gelisteten im Königreich (alle Allianzen, nur die Zahl) je Ausgabe, gleiche Reihenfolge wie ev.
     officer/armament/allout = Ranglisten des Königreichs (API), nur Top 100, nur aktuelle Mitglieder; eigene Datei, siehe Admin.
     Eine Disziplin ohne Eintrag = keine Punkte. Spieler-IDs gibt es hier nicht. Eine Datei mit nur einer Season
     im alten Format (season, lastUpdated, players, ohne „seasons“) wird ebenfalls gelesen.
     Im Speicher: ALL = die ganze Datei { SE:[{n, stamp, P}], W, stamp (jüngste Season), alliance, source, note },
     D = die gewählte Season als Ansicht { P, stamp, season, alliance, source, note, W }. */
  const num = (v) => { if (v == null || v === '' || typeof v === 'boolean') return null; const n = Number(v); return Number.isFinite(n) && n >= 0 ? Math.round(n) : null; };
  function normPlayers(list, W, sn) {
    const P = [], seen = new Set(), pre = sn ? 'Season ' + sn + ': ' : '';
    list.forEach((p) => {
      const name = cleanName(p && p.name); if (!name) { W.push(pre + 'Ein Eintrag ohne Namen wurde übersprungen.'); return; }
      const key = flat(name); if (seen.has(key)) { W.push(pre + '„' + name + '“ steht doppelt in der Datei; der zweite Eintrag wurde übersprungen.'); return; }
      seen.add(key);
      const m = {};
      MET.forEach((M) => {
        const o = p[M.k]; if (!o || typeof o !== 'object') return;
        const tt = num(o.t), ll = num(o.l);
        let d = null; if (M.nd && Array.isArray(o.d)) d = Array.from({ length: M.nd }, (_, i) => num(o.d[i]) || 0);
        const kr = Array.isArray(o.kr) ? Array.from({ length: M.nd || 1 }, (_, i) => Math.max(0, Math.round(num(o.kr[i]) || 0))) : null;   // Platz im Königreich je Ausgabe (0 = nicht in den Top 100)
        if (tt == null && ll == null && !d) return;
        m[M.k] = { t: tt, l: ll, d: d, kr: kr && kr.some((v) => v > 0) ? kr : null };
        if (M.lg && Array.isArray(o.g)) { const g = [0, 1].map((i) => Math.max(0, num(o.g[i]) || 0)); if (g[0] + g[1] > 0) m[M.k].g = g; }   // Punkte je Legion [Legion 1, Legion 2]
        if (M.kd && m[M.k].kr && Array.isArray(o.kv)) m[M.k].kv = Array.from({ length: M.nd }, (_, i) => Math.max(0, num(o.kv[i]) || 0));   // Punkte je Tag beim Stand der Rangliste
      });
      P.push({ name: name, key: key, left: p.left === true || p.left === 1, ps: p.ps === 'later' || p.ps === 'none' ? p.ps : '', m: m, gone: false });
    });
    return P;
  }
  function mkAll(SE, W, alliance, source, note) {
    const st = SE.map((s) => s.stamp).filter(Number.isFinite);
    return { SE: SE, W: W, stamp: st.length ? Math.max.apply(null, st) : NaN, alliance: alliance, source: source, note: note };
  }
  /* Der Export der Folgeseason nennt den Wert „Zyklus davor“. Fehlt er in der Season selbst (z. B. Wochenbeitrag in Season 24, den erst der Export von Season 25 kennt),
     gilt er als Wert dieser Season. Wer dort gar nicht steht, wird dafür ergänzt. Werte, die es schon gibt, bleiben unverändert. */
  function fillFromNext(SE) {
    SE.forEach((s, i) => {
      const next = SE[i + 1]; if (!next || next.n !== s.n + 1) return;
      const by = new Map(s.P.map((p) => [p.key, p]));
      next.P.forEach((q) => MET.forEach((M) => {
        if (M.ext || !M.c.l) return; const m = q.m[M.k]; if (!m || !(m.l > 0)) return;
        let p = by.get(q.key);
        if (!p) { p = { name: q.name, key: q.key, left: q.left, ps: '', m: {}, gone: false }; s.P.push(p); by.set(q.key, p); }
        const o = p.m[M.k]; if (o && o.t > 0) return;
        p.m[M.k] = { t: m.l, l: o && o.l != null ? o.l : null, d: null, kr: null };
      }));
    });
  }
  /* „ausgetreten“ gilt über alle Seasons nach dem Stand der jüngsten Season: Wer dort „Left“ ist oder fehlt, ist heute nicht mehr dabei
     (auch wenn er in einer älteren Season noch „In alliance“ war). */
  function markGone(SE) {
    const last = SE[SE.length - 1], now = new Map(last.P.map((p) => [p.key, p.left]));
    SE.forEach((s) => s.P.forEach((p) => { p.gone = now.has(p.key) ? now.get(p.key) : true; }));
  }
  function normalize(raw) {
    const W = [], bad = 'Die Datei ist keine Scorecard-Datei (es fehlt „seasons“).';
    if (!raw || typeof raw !== 'object') throw new Error(bad);
    const src = Array.isArray(raw.seasons) ? raw.seasons : Array.isArray(raw.players) ? [{ season: raw.season, updated: raw.lastUpdated, players: raw.players }] : null;
    if (!src) throw new Error(bad);
    const SE = [], seen = new Set();
    src.forEach((s) => {
      const n = Math.round(Number(s && s.season));
      if (!(n >= 1 && n <= 999)) { W.push('Ein Eintrag ohne gültige Season-Nummer wurde übersprungen.'); return; }
      if (seen.has(n)) { W.push('Season ' + n + ' steht doppelt in der Datei; der zweite Eintrag wurde übersprungen.'); return; }
      seen.add(n);
      const P = normPlayers(Array.isArray(s.players) ? s.players : [], W, n);
      if (!P.length) { W.push('Season ' + n + ' enthält keine Spieler und wurde übersprungen.'); return; }
      const stamp = parseIso(s.updated);
      if (s.updated && !Number.isFinite(stamp)) W.push('Season ' + n + ': Der Stand „' + str(s.updated) + '“ ist keine Zeitangabe.');
      const ev = {}; MET.forEach((M) => { const cap = isRg(M) ? 2 : M.ed ? M.nd : M.lg ? 4 : 0; if (!cap || !s.ev || !Array.isArray(s.ev[M.k])) return; const u = Array.from(new Set(s.ev[M.k].map(str).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x)))).sort().slice(0, cap); if (u.length) ev[M.k] = u; });   // Strongest Governor und die Events über die ganze Season: erster und letzter Tag
      /* kg = Median der Top 100 des Königreichs je Ausgabe (gleiche Reihenfolge wie ev; Strongest Governor: ein Wert); 0 = nicht erfasst */
      const kg = {}; MET.forEach((M) => { if (!(M.top || M.k === 'gov') || !s.kg || !Array.isArray(s.kg[M.k])) return; const len = M.k === 'gov' ? 1 : (ev[M.k] || []).length; if (!len) return; const a = Array.from({ length: len }, (_, i) => num(s.kg[M.k][i]) || 0); if (a.some((v) => v > 0)) kg[M.k] = a; });
      /* lg = Tage, für die je Mitglied die Legion bekannt ist (Tri-Alliance Clash, Swordland Showdown); die Punkte je Legion stehen beim Spieler in „g“ */
      const lg = {}; MET.forEach((M) => { if (!M.lg || !s.lg || !Array.isArray(s.lg[M.k])) return; const u = s.lg[M.k].map(str).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x)).sort(); if (u.length) lg[M.k] = u; });
      /* tot = Punkte der ganzen Allianz laut Spiel je Ausgabe (gleiche Reihenfolge wie ev); 0 = nicht erfasst */
      const tot = {}; MET.forEach((M) => { if (!M.ed || !s.tot || !Array.isArray(s.tot[M.k])) return; const a = Array.from({ length: (ev[M.k] || []).length }, (_, i) => num(s.tot[M.k][i]) || 0); if (a.some((v) => v > 0)) tot[M.k] = a; });
      /* live = Events mit Tagen, deren Werte in dieser Season noch laufen (Zwischenstand) */
      const live = MET.filter((M) => M.kd && Array.isArray(s.live) && s.live.indexOf(M.k) >= 0).map((M) => M.k);
      SE.push({ n: n, stamp: Number.isFinite(stamp) ? stamp : NaN, ev: ev, kg: kg, tot: tot, lg: lg, live: live, P: P });
    });
    if (!SE.length) throw new Error('Die Datei enthält keine Spieler.');
    SE.sort((a, b) => a.n - b.n);
    return mkAll(SE, W, str(raw.alliance) || 'EVO', str(raw.source) || 'Scorecard export', str(raw.note).slice(0, 300));
  }
  /* „ev“ immer in der Reihenfolge der Events, damit dieselben Daten immer dieselbe Datei ergeben */
  const evStr = (ev) => { const o = {}; MET.forEach((M) => { if ((M.ed || M.lg || isRg(M)) && ev && ev[M.k] && ev[M.k].length) o[M.k] = ev[M.k]; }); return Object.keys(o).length ? JSON.stringify(o) : ''; };
  const kgStr = (kg) => { const o = {}; MET.forEach((M) => { if (kg && kg[M.k] && kg[M.k].some((v) => v > 0)) o[M.k] = kg[M.k]; }); return Object.keys(o).length ? JSON.stringify(o) : ''; };
  const totStr = (tot) => { const o = {}; MET.forEach((M) => { if (tot && tot[M.k] && tot[M.k].some((v) => v > 0)) o[M.k] = tot[M.k]; }); return Object.keys(o).length ? JSON.stringify(o) : ''; };
  function serialize(d) {
    const ser = (s) => {
      const pl = s.P.slice().sort((a, b) => cmpS(flat(a.name), flat(b.name)) || cmpS(a.name, b.name)).map((p) => {
        const o = { name: p.name }; if (p.left) o.left = true; if (p.ps) o.ps = p.ps;
        MET.forEach((M) => { const m = p.m[M.k]; if (!m) return; const q = {}; if (m.d) q.d = m.d; if (m.kr) q.kr = m.kr; if (M.kd && m.kr && m.kv) q.kv = m.kv; if (M.lg && m.g) q.g = m.g; if (m.t != null) q.t = m.t; if (m.l != null) q.l = m.l; o[M.k] = q; });
        return '      ' + JSON.stringify(o);
      });
      return '    {"season": ' + s.n + ', "updated": ' + JSON.stringify(isoT(s.stamp)) + (evStr(s.ev) ? ', "ev": ' + evStr(s.ev) : '') + (kgStr(s.kg) ? ', "kg": ' + kgStr(s.kg) : '') + (totStr(s.tot) ? ', "tot": ' + totStr(s.tot) : '') + (s.lg && Object.keys(s.lg).length ? ', "lg": ' + JSON.stringify(s.lg) : '') + (s.live && s.live.length ? ', "live": ' + JSON.stringify(s.live) : '') + ', "players": [\n' + pl.join(',\n') + '\n    ]}';
    };
    return '{\n  "scorecard": 2,\n  "lastUpdated": ' + JSON.stringify(isoT(d.stamp)) + ',\n  "alliance": ' + JSON.stringify(d.alliance) + ',\n  "source": ' + JSON.stringify(d.source) + ',\n  "note": ' + JSON.stringify(d.note) + ',\n  "seasons": [\n' + d.SE.map(ser).join(',\n') + '\n  ]\n}\n';
  }

  /* ---------- Rechnen: alles je Season und für „Alle Seasons“ (immer mit den Ausgetretenen) ---------- */
  const S = { data: null, mode: 'loading', sea: 0, want: 0, lg: 0, metric: 'brawl', tab: 'all', hAll: false, hOpen: {}, pm: 'single', pk: '', cmp: [], sort: 'brawl', dir: -1, q: '', topAll: false, tAll: false, noOpen: false, dKey: '', dSel: -1, mark: '', kInf: false, pd: -1, hl: '', err: '', warn: [], base: null, lastTry: 0 };
  /* Auswahl innerhalb einer Ansicht zurücksetzen (neue Season, neues Event, neue Daten): Tag, Markierung, aufgeklappte Listen */
  const resetSel = () => { S.dSel = -1; S.kKey = ''; S.kAll = false; S.topAll = false; S.tAll = false; S.mark = ''; S.kInf = false; S.pd = -1; S.hl = ''; };
  let ALL = null, D = null, C = null, CS = {}, CL = {}, ROSTER = [];
  const hasPts = (p) => MET.some((M) => p.m[M.k] && p.m[M.k].t > 0);
  const rosterOf = (P) => P.filter((p) => p.ps !== 'later' || hasPts(p));   // alle, auch die Ausgetretenen; „Joined later“ nur mit Punkten
  function metricsOf(P, ev, kg, prev, only) {
    const R = rosterOf(P), out = {}, PR = prev ? rosterOf(prev.P) : [];
    (only || MET).forEach((M) => {
      const rows = [], lv = [], part = M.eds && ((ev && ev[M.k]) || []).length < M.eds;   // Season mit weniger Ausgaben als eine volle: kein Vergleich mit dem Zyklus davor (Äpfel mit Birnen)
      let lastSum = 0, lastN = 0, gone = [];   // gone = im Zyklus davor mit Punkten, jetzt ohne
      R.forEach((p) => {
        const m = p.m[M.k]; if (!m) return;
        const tt = m.t > 0 ? m.t : 0, ll = !part && m.l > 0 ? m.l : 0;
        if (ll) { lastSum += ll; lastN++; lv.push(ll); }
        if (tt) { rows.push({ p: p, v: tt, l: ll || null, d: m.d, kr: m.kr || null, kv: m.kv || null, g: m.g || null }); } else if (ll) gone.push({ p: p, l: ll });
      });
      // Summe, Median und Schnitt „davor“ aus der Vorseason in der Datei (wenn sie Werte hat und vollständig ist), sonst aus den Zyklus-davor-Werten der Spieler
      const full = !M.eds || ((prev && prev.ev && prev.ev[M.k]) || []).length >= M.eds;
      const before = prev && !part && full ? PR.filter((p) => p.m[M.k] && p.m[M.k].t > 0) : [];
      if (before.length) {
        const have = new Set(rows.map((x) => x.p.key));
        lv.length = 0; before.forEach((p) => lv.push(p.m[M.k].t)); lastSum = sum(lv); lastN = lv.length;
        gone = before.filter((p) => !have.has(p.key)).map((p) => ({ p: p, l: p.m[M.k].t }));
      }
      rows.sort((a, b) => b.v - a.v || cmpS(a.p.name, b.p.name));
      rows.forEach((x) => { x.kb = 0; x.ki = -1; if (x.kr) x.kr.forEach((v, i) => { if (v > 0 && (!x.kb || v < x.kb)) { x.kb = v; x.ki = i; } }); });   // bester Platz im Königreich und in welcher Ausgabe
      let r = 0; rows.forEach((x, i) => { if (!i || x.v !== rows[i - 1].v) r = i + 1; x.r = r; });
      const asc = rows.map((x) => x.v).reverse(), total = sum(asc), n = asc.length;
      lv.sort((a, b) => a - b);
      const km = kg && kg[M.k] && kg[M.k].some((v) => v > 0) ? kg[M.k] : null;   // Median der Top 100 des Königreichs je Ausgabe
      const c = { M: M, km: km, hasK: !M.kd && rows.some((x) => x.kb > 0), kd: !!M.kd && rows.some((x) => x.kb > 0), lgs: !!M.lg && rows.some((x) => x.g), part: !!part, got: ev && ev[M.k] ? ev[M.k].length : 0, rows: rows, n: n, sum: total, lastSum: lastSum, lastN: lastN, gone: gone, map: new Map(rows.map((x) => [x.p.key, x])),
        zero: !P.some((p) => p.m[M.k] && p.m[M.k].t > 0),   // in der ganzen Season hat niemand Punkte (noch nicht gespielt oder nicht im Export)
        delta: lastSum > 0 && n ? (total - lastSum) / lastSum : null, lmed: lv.length ? pctl(lv, 0.5) : null };
      if (n) { c.med = pctl(asc, 0.5); c.q1 = pctl(asc, 0.25); c.q3 = pctl(asc, 0.75); c.p5 = pctl(asc, 0.05); c.p95 = pctl(asc, 0.95); c.best = rows[0]; }
      if (M.nd) { c.days = []; for (let i = 0; i < M.nd; i++) { const a = rows.map((x) => (x.d ? x.d[i] : 0)).filter((v) => v > 0).sort((x, y) => x - y); c.days.push({ sum: sum(a), n: a.length, med: a.length ? pctl(a, 0.5) : 0 }); } }
      if (M.ed && M.top && c.days) { c.nk = c.days.map((d, i) => d.n > 0 && !rows.some((x) => x.kr && x.kr[i] > 0)); c.mix = c.nk.some(Boolean); }   // nk = Ausgaben mit Punkten, aber ohne Platz im Königreich
      out[M.k] = c;
    });
    return { R: R, C: out };
  }
  /* „Alle Seasons“ (S.sea = ALLSEA): je Spieler die Summe der Punkte aus allen Seasons. Ohne Zyklus davor, ohne Tage und Ausgaben, ohne Platz im Königreich
     (die gibt es nur je Ausgabe). Name und „ausgetreten“ nach dem jüngsten Stand. */
  const ALLSEA = -1;
  function mergeAll(SE) {
    const by = new Map(), P = [];
    SE.forEach((s) => s.P.forEach((p) => {
      let q = by.get(p.key);
      if (!q) { q = { name: p.name, key: p.key, left: false, ps: '', m: {}, gone: false }; by.set(p.key, q); P.push(q); }
      q.name = p.name; q.left = p.left; q.ps = p.ps; q.gone = p.gone;
      MET.forEach((M) => { const m = p.m[M.k]; if (!m || !(m.t > 0)) return; const o = q.m[M.k] || (q.m[M.k] = { t: 0, l: null, d: null, kr: null }); o.t += m.t; if (m.g) o.g = [0, 1].map((i) => (o.g ? o.g[i] : 0) + m.g[i]); });
    }));
    return P;
  }
  /* Season und Event gehören zusammen: Hat das gewählte Event in der Season keine Punkte, öffnet sich die jüngste Season, in der es welche hat.
     S.want = zuletzt selbst gewählte Season; sie kommt wieder, sobald ein Event dort Punkte hat. */
  const seaHas = (n, k) => (n === ALLSEA ? ALL.SE.length > 1 : !!(CS[n] && CS[n].C[k].n));
  function seaFor(k) {
    if (S.want && seaHas(S.want, k)) return S.want;
    for (let i = ALL.SE.length - 1; i >= 0; i--) if (seaHas(ALL.SE[i].n, k)) return ALL.SE[i].n;
    return S.sea;
  }
  function selectSeason() {
    const last = ALL.SE[ALL.SE.length - 1];
    if (S.sea === ALLSEA && ALL.SE.length > 1) {
      D = { P: mergeAll(ALL.SE), ev: {}, lg: {}, stamp: last.stamp, season: 0, all: true, alliance: ALL.alliance, source: ALL.source, note: ALL.note, W: ALL.W };
      return;
    }
    if (!ALL.SE.some((s) => s.n === S.sea)) S.sea = last.n;
    const s = ALL.SE.find((x) => x.n === S.sea);
    D = { P: s.P, ev: s.ev || {}, lg: s.lg || {}, stamp: s.stamp, season: s.n, all: false, alliance: ALL.alliance, source: ALL.source, note: ALL.note, W: ALL.W };
  }
  /* Nennt das Spiel die Punkte der ganzen Allianz, gelten sie als Summe; die Mitglieder-Werte (nur Top 100) sind dann nur ein Teil davon. Kein Vergleich mit dem Zyklus davor. */
  function allyTotals(C, tot) {
    MET.forEach((M) => { const c = C[M.k], a = tot && tot[M.k]; if (!a || !c || !c.days) return; c.days.forEach((d, i) => { if (a[i] > 0) d.sum = a[i]; }); c.sum = sum(c.days.map((d) => d.sum)); c.tot = true; c.delta = null; });
  }
  function calc() {
    CS = {}; ALL.SE.forEach((s) => { CS[s.n] = metricsOf(s.P, s.ev, s.kg, ALL.SE.find((x) => x.n === s.n - 1)); allyTotals(CS[s.n].C, s.tot); (s.live || []).forEach((k) => { if (CS[s.n].C[k]) CS[s.n].C[k].live = true; }); });
    if (D.all) { CS[0] = metricsOf(D.P, {}, {}); MET.forEach((M) => { const c = CS[0].C[M.k]; if (c.lgs) c.lgs = ALL.SE.every((s) => { const x = CS[s.n].C[M.k]; return !x.n || x.lgs; }); }); MET.forEach((M) => { const c = CS[0].C[M.k]; c.mix = ALL.SE.some((s) => CS[s.n].C[M.k].mix); if (ALL.SE.some((s) => CS[s.n].C[M.k].tot)) { c.tot = true; c.sum = sum(ALL.SE.map((s) => CS[s.n].C[M.k].sum)); c.delta = null; } }); }   // Alle Seasons: nur wenn jede Season die Legion kennt
    CL = {}; ROSTER = CS[D.season].R; C = CS[D.season].C;
  }
  /* ---------- Legion 1 und 2 (Tri-Alliance Clash, Swordland Showdown): dieselben Kennzahlen, aber nur mit den Punkten dieser Legion ----------
     n = Season (0 = alle). „Davor“ ist dieselbe Legion in der Season davor; das gibt es nur, wenn in beiden Seasons alle Punkte einer Legion zugeordnet sind.
     Je Mitglied zählt für die Veränderung sein eigener Wert im Zyklus davor, auch wenn es damals in der anderen Legion war. */
  const lgGap = (c) => c.sum - sum(c.rows.map((x) => (x.g ? x.g[0] + x.g[1] : 0)));   // Punkte aus Kämpfen ohne Angabe der Legion
  function legionC(k, L, n) {
    const id = n + '|' + k + '|' + L; if (CL[id]) return CL[id];
    const M = MET.find((x) => x.k === k), s = n ? ALL.SE.find((x) => x.n === n) : null, pv = s && ALL.SE.find((x) => x.n === n - 1), full = CS[n].C[k], fp = pv && CS[pv.n].C[k];
    const cmp = !!(fp && fp.lgs && !lgGap(full) && !lgGap(fp));
    const pick = (P, l) => P.map((p) => { const m = p.m[k], v = m && m.g ? m.g[L - 1] : 0; return Object.assign({}, p, { m: v > 0 ? { [k]: { t: v, l: l && cmp ? m.l : null, d: null, kr: null } } : {} }); });
    const c = metricsOf(pick(s ? s.P : D.P, true), {}, {}, cmp ? { P: pick(pv.P, false), ev: {} } : null, [M]).C[k];
    c.gone = c.gone.filter((x) => !full.map.has(x.p.key));   // wer jetzt in der anderen Legion Punkte hat, fehlt nicht
    c.zero = full.zero; c.L = L; c.of = full.n; c.fullL = full.lastN > 0;
    return (CL[id] = c);
  }
  /* gewählte Legion (0 = alle) und die Zahlen, die die Allianz-Ansicht gerade zeigt */
  const lgSel = () => (C[S.metric].lgs ? S.lg : 0);
  const viewC = () => { const L = lgSel(); return L ? legionC(S.metric, L, D.season) : C[S.metric]; };
