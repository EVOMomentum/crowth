  /* ---------- Event-Menü in der Überschrift der Karte (mit Icons), Spieler Einzeln/Vergleich ---------- */
  const CMPC = ['#2b4c6f', '#eb6834', '#3f95ea', '#c2428f', '#7a6a00'];   // Farben der Spieler im Vergleich: ohne Grün, das heißt „ausgewählt“
  const byKey = (k) => ROSTER.find((p) => p.key === k);
  /* Mitglied, auch wenn es in der gezeigten Season nicht dabei war (stub, ohne Punkte): so bleibt es beim Wechsel des Events ausgewählt */
  function plOf(k) {
    const p = byKey(k); if (p || !k) return p;
    for (let i = ALL.SE.length - 1; i >= 0; i--) { const q = CS[ALL.SE[i].n].R.find((y) => y.key === k); if (q) return { name: q.name, key: q.key, left: q.left, ps: '', gone: q.gone, m: {}, stub: true }; }
    return null;
  }
  function curPk() {
    if (S.pk && plOf(S.pk)) return S.pk;
    const c = C[S.metric]; return c && c.n ? c.rows[0].p.key : (ROSTER[0] ? ROSTER[0].key : '');
  }
  const selOn = (k) => (S.tab !== 'pl' ? k === S.hl : S.pm === 'compare' ? S.cmp.indexOf(k) >= 0 : k === curPk());   // S.hl = Mitglied, dessen Platz in der Spieler-Ansicht angetippt wurde
  const metricOf = (k) => MET.find((M) => M.k === k) || MET[0];
  const chevron = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

  function renderEv() {
    if (!C) return;
    const k = S.metric;
    $('evI').innerHTML = ic(k); $('evV').textContent = t('m_' + k);
    $('evS').textContent = seaT() + [evDays(metricOf(k)) || evSpan(metricOf(k))].filter(Boolean).map((x) => ' · ' + x).join('');
    /* Summe der Season, die sich beim Antippen öffnet; ist es eine andere als die gezeigte, steht sie dabei */
    $('evMenu').innerHTML = MET.map((M) => { const n = M.k === k ? S.sea : seaFor(M.k), c = n === ALLSEA ? { n: 1, sum: ALL.SE.reduce((a, s) => a + CS[s.n].C[M.k].sum, 0) } : CS[n].C[M.k];
      return '<li role="option" tabindex="' + (M.k === k ? 0 : -1) + '" data-m="' + M.k + '" aria-selected="' + (M.k === k) + '">' + ic(M.k) + '<span class="en">' + esc(t('m_' + M.k)) + '</span><span class="ev mono">' + (n !== S.sea ? '<i>S' + n + '</i> ' : '') + (c.n ? fmtC(c.sum) : '–') + '</span></li>'; }).join('');
  }
  function renderPl() {
    keepFocus($('plSeg'), () => { $('plSeg').innerHTML = [['single', 'plOne'], ['compare', 'plCmp']].map((a) =>
      '<button type="button" class="es-pill' + (S.pm === a[0] ? ' on' : '') + '" data-p="' + a[0] + '" aria-pressed="' + (S.pm === a[0]) + '">' + esc(t(a[1])) + '</button>').join(''); });
  }
  /* Hauptansicht: Allianz | Spieler */
  const VT = [['all', 'tabAll', '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>'], ['pl', 'tabPl', '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>']];
  const calm = () => !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches);   // Bewegung reduzieren
  /* Tastatur: Wird eine Schaltergruppe neu aufgebaut, bleibt der Fokus auf dem gleichen Schalter (sonst springt er an den Seitenanfang) */
  function keepFocus(el, fn) {
    const a = document.activeElement, at = a && el.contains(a) ? Array.from(a.attributes).find((x) => /^data-/.test(x.name)) : null;
    fn();
    if (at) { const b = Array.from(el.querySelectorAll('button')).find((x) => x.getAttribute(at.name) === at.value); if (b) b.focus({ preventScroll: true }); }
  }
  /* Allianz-Ansicht, ab 900 px: Karten auf zwei Spalten verteilen. Reihenfolge Top 10 oder Königreich (nur eine von beiden ist sichtbar), Veränderung, Teilnahme; jede Karte kommt in die
     jeweils kürzere Spalte. Gemessen wird einmal beim Aufbau; wer eine Liste aufklappt, verschiebt danach nichts mehr. */
  const COLQ = window.matchMedia ? window.matchMedia('(min-width:900px)') : null;
  function balanceCols() {
    const L = $('colL'), R = $('colR'); if (!L || !R) return;
    const cs = ['tCard2', 'kCard', 'cCard2', 'pCard2'].map($).filter(Boolean);
    cs.forEach((e) => L.appendChild(e));   // zuerst alle in eine Spalte, so haben sie alle die Spaltenbreite
    if (!COLQ || !COLQ.matches || S.tab !== 'all') return;
    const vis = cs.filter((e) => !e.hidden), hs = vis.map((e) => e.offsetHeight + 16);
    let best = null;
    for (let m = 0; m < (1 << vis.length); m++) {   // Bit i gesetzt = Karte i rechts; die erste sichtbare Karte bleibt links
      if (m & 1) continue;
      let hl = 0, hr = 0; vis.forEach((e, i) => { if (m & (1 << i)) hr += hs[i]; else hl += hs[i]; });
      const gap = Math.abs(hl - hr), pen = vis.length > 1 && !(m & 2) ? 40 : 0;   // zweite Karte (Veränderung) lieber rechts neben der ersten
      if (!best || gap + pen < best.s) best = { m: m, s: gap + pen };
    }
    if (best) vis.forEach((e, i) => { if (best.m & (1 << i)) R.appendChild(e); });
  }
  /* Grüne Pille unter dem gewählten Schalter: sitzt hinter den Schaltern und gleitet beim Wechsel zum neuen Platz (translate/width per CSS-Übergang),
     dabei läuft kurz die Dehnen-und-Stauchen-Animation (scale). instant = ohne Übergang (erste Platzierung, Fenstergröße, Schrift geladen).
     key = Name der Gruppe: Die Karten werden bei jeder Auswahl neu aufgebaut, deshalb steht die letzte Lage in GL und die neue Pille startet von dort. */
  const GL = {};
  function glideSync(host, onSel, instant, key) {
    if (!host) return;
    let g = host.querySelector(':scope > .glide'), was = g && g.dataset.x != null ? { x: +g.dataset.x, y: +g.dataset.y, w: +g.dataset.w, h: +g.dataset.h } : null;
    if (!g) { g = document.createElement('span'); g.className = 'glide'; g.setAttribute('aria-hidden', 'true'); host.insertBefore(g, host.firstChild); host.classList.add('has-glide'); if (key && GL[key]) was = GL[key]; }
    const on = host.querySelector(onSel);
    if (!on || !on.offsetWidth) { g.style.opacity = '0'; delete g.dataset.x; if (key) delete GL[key]; return; }
    const hb = host.getBoundingClientRect(), b = on.getBoundingClientRect(), now = { x: b.left - hb.left - host.clientLeft, y: b.top - hb.top - host.clientTop, w: b.width, h: b.height };
    const put = (o) => { [['--gx', o.x], ['--gy', o.y], ['--gw', o.w], ['--gh', o.h]].forEach((a) => g.style.setProperty(a[0], a[1].toFixed(2) + 'px')); };
    const moved = was && !instant && ['x', 'y', 'w'].some((k) => Math.abs(was[k] - now[k]) > 0.5);
    g.style.opacity = '1'; g.style.borderRadius = getComputedStyle(on).borderRadius;
    g.classList.add('nt'); put(moved ? was : now); void g.offsetWidth; g.classList.remove('nt');
    if (moved) { put(now); g.classList.remove('go'); void g.offsetWidth; g.classList.add('go'); }
    Object.assign(g.dataset, now); if (key) GL[key] = now;
  }
  /* Pillen und Säulen in den Karten; der Schlüssel enthält Season und Event, damit nichts zwischen zwei verschiedenen Events hin und her gleitet */
  const glideIn = (instant) => { if (!D) return; const k = dayKey(); [['#plSeg', '.es-pill.on', 'pl'], ['#dBody .sc-days', '.pw-d.on', 'd' + k], ['#kBody .sc-keds', '.es-pill.on', 'k' + k], ['#sBody .sc-days', '.pw-d.on', 'p' + k], ['#sBody .sc-cd', '.pw-d.on', 'v' + k], ['#dBody .sc-hs', '.sc-hc.on', 'sd'], ['#dBody .sc-lg', '.sc-hc.on', 'lg'], ['#sBody .sc-hs', '.sc-hc.on', 'sp'], ['#sBody .sc-pev', '.sc-pe.on', 'ev']].forEach((a) => glideSync(document.querySelector(a[0]), a[1], instant, a[2])); };
  const glideAll = (instant) => { glideSync($('vt'), '.vt-b.on', instant); glideSync($('langG'), 'button[aria-pressed=true]', instant); glideIn(instant); };
  function renderTab() {
    const vt = $('vt'); vt.setAttribute('aria-label', t('tabAria'));
    const have = vt.querySelectorAll('.vt-b');
    if (have.length === VT.length) have.forEach((b, i) => { const on = S.tab === VT[i][0]; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.querySelector('span').textContent = t(VT[i][1]); });   // vorhandene Schalter nur umschalten: der Fokus bleibt, die Pille gleitet
    else keepFocus(vt, () => { vt.innerHTML = VT.map((a) => '<button type="button" class="vt-b' + (S.tab === a[0] ? ' on' : '') + '" data-t="' + a[0] + '" aria-pressed="' + (S.tab === a[0]) + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + a[2] + '</svg><span>' + esc(t(a[1])) + '</span></button>').join(''); });
    glideSync(vt, '.vt-b.on');
    $('bar').hidden = S.tab !== 'pl';
    const card = $(S.tab === 'pl' ? 'sCard' : 'dCard'), hd = $('evHd'); if (hd.parentElement !== card) card.insertBefore(hd, card.firstChild);   // die Überschrift mit dem Event-Menü steht in der sichtbaren Karte
    const g = document.querySelector('.sc-grid'); if (g) g.setAttribute('data-tab', S.tab);
  }
  function setTab(v) {
    if (v !== 'all' && v !== 'pl') return;
    const was = S.tab; S.tab = v;
    renderTab(); renderDetail(); renderPlayer(); renderTop(); renderKc(); balanceCols(); glideIn();
    if (v !== was) { const el = $('vt'); if (el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start', behavior: 'auto' }); }
  }
  /* Menü, Spielerauswahl und Anleitung wachsen aus dem Schalter heraus, der sie öffnet, und ziehen sich beim Schließen dorthin zurück.
     popFrom() setzt den Ursprung der Bewegung (--ox, --oy) auf die Mitte dieses Schalters; die Bewegung selbst steht in add.css (Klassen in / out). */
  const OUT = 150;   // Dauer beim Schließen in ms, wie in add.css
  function popFrom(el, btn) {
    el.classList.remove('in', 'out');
    const a = btn.getBoundingClientRect(), r = el.getBoundingClientRect(), lim = (v, m) => Math.max(0, Math.min(m, v)).toFixed(1) + 'px';
    el.style.setProperty('--ox', lim(a.left + a.width / 2 - r.left, r.width)); el.style.setProperty('--oy', lim(a.top + a.height / 2 - r.top, r.height));
    el.style.setProperty('--dy', a.top + a.height / 2 > r.top + r.height ? '1' : '-1'); el.classList.add('in');
  }
  const popT = new Map();
  /* schließen: erst zurückziehen, dann done() */
  function popOut(el, done) {
    clearTimeout(popT.get(el)); el.classList.remove('in', 'out'); if (calm()) { done(); return; }
    el.classList.add('out'); popT.set(el, setTimeout(() => { done(); el.classList.remove('out'); }, OUT));
  }
  const evIsOpen = () => $('evBtn').getAttribute('aria-expanded') === 'true';
  function evOpen(open, focus) {
    const m = $('evMenu'), was = evIsOpen(); $('evBtn').setAttribute('aria-expanded', String(open)); m.inert = !open;
    if (!open) { if (was) popOut(m, () => { m.hidden = true; m.classList.remove('up'); }); if (focus) $('evBtn').focus(); return; }
    clearTimeout(popT.get(m)); m.classList.remove('in', 'out'); m.hidden = false;
    m.style.left = '0px'; m.style.maxWidth = m.style.maxHeight = ''; m.classList.remove('up');
    const vw = document.documentElement.clientWidth, vh = window.innerHeight, hd = $('evHd').getBoundingClientRect(), r = m.getBoundingClientRect();
    if (r.right > vw - 12) m.style.left = -(r.right - (vw - 12)) + 'px';
    const r2 = m.getBoundingClientRect(); if (r2.left < 12) { m.style.maxWidth = Math.max(180, vw - 24) + 'px'; m.style.left = (12 - hd.left) + 'px'; }
    /* Höhe: bis zum Bildschirmrand, der Rest scrollt im Menü. Ist unten zu wenig Platz, geht es nach oben auf */
    const below = vh - hd.bottom - 16, above = hd.top - 16, up = r.height > below && below < 260 && above > below;
    m.classList.toggle('up', up); if (r.height > (up ? above : below)) m.style.maxHeight = Math.max(200, up ? above : below) + 'px';
    popFrom(m, $('evC'));
    const o = m.querySelector('[aria-selected=true]') || m.firstElementChild; if (o) { o.focus({ preventScroll: true }); m.scrollTop = o.offsetTop - (m.clientHeight - o.offsetHeight) / 2; }
  }
  function setMode(v) {
    if (v === S.pm) return;
    S.pm = v;
    if (v === 'compare' && S.cmp.filter(plOf).length < 2) { const a = curPk(), o = C[S.metric].rows.map((x) => x.p.key).filter((k) => k !== a)[0]; S.cmp = [a, o].filter(Boolean); }
    renderPl(); renderPlayer(); renderTop(); glideIn();
  }

  /* ---------- Spieler: Einzelkarte und Vergleich ---------- */
  function singleHtml() {
    const p = plOf(curPk()), M = metricOf(S.metric);
    const ent = '<button type="button" class="gw-ent" id="sChg" aria-haspopup="dialog">' + av(p, 72, 'xl') + '<span class="sc-who"><span class="gw-nm"><b>' + esc(p.name) + '</b>' + goneB(p) + '</span><span class="sc-chg">' + esc(t('sChange')) + chevron + '</span></span></button>';
    const pe = (m) => { const c = C[m.k], x = c.map.get(p.key);
      return '<button type="button" class="sc-pe' + (m.k === S.metric ? ' on' : '') + '" data-m="' + m.k + '" aria-pressed="' + (m.k === S.metric) + '">' + ic(m.k) + '<span class="n">' + esc(t('m_' + m.k)) + '</span><span class="v mono">' + (x ? fmtC(x.v) : '–') + '</span><small>' + (x ? esc(t('rkAs', { r: x.r })) + (kShort(m, c, x) ? ' · ' + esc(kShort(m, c, x)) : '') : NB) + '</small></button>'; };
    const has = MET.filter((m) => C[m.k].map.has(p.key)), no = MET.filter((m) => !C[m.k].map.has(p.key));   // Events ohne Punkte stehen eingeklappt darunter
    const evs = '<h3 class="sc-h3">' + esc(t('sEvents')) + '<small>' + esc(seaT()) + '</small></h3>' + (has.length ? '<div class="sc-pev" role="group" aria-label="' + esc(t('sEvents')) + '">' + has.map(pe).join('') + '</div>' : '') +
      (no.length ? '<details class="sc-fold sc-pno"' + (S.noOpen ? ' open' : '') + '><summary class="sc-h3">' + esc(t('sNo', { n: no.length })) + '</summary><div class="sc-pev">' + no.map(pe).join('') + '</div></details>' : '');
    return '<div class="phero">' + ent + '</div>' + metricBlock(p, M) + evs;
  }
  function compareHtml() {
    S.cmp = S.cmp.filter(plOf);
    const keys = S.cmp, M = metricOf(S.metric), c = C[M.k];
    const chips = keys.map((k, i) => { const p = plOf(k);
      return '<span class="sc-cc"><i class="cmp-dot" style="background:' + CMPC[i] + '"></i>' + av(p, 24) + '<b>' + esc(p.name) + '</b>' + goneB(p) + '<button type="button" class="sc-cx" data-k="' + esc(k) + '" aria-label="' + esc(t('cmpRm', { n: p.name })) + '">✕</button></span>'; }).join('');
    const add = keys.length < 5 ? '<button type="button" class="sc-add" id="cAdd">+ ' + esc(t('cmpAdd')) + '</button>' : '';
    let h = '<div class="sc-cchips">' + chips + add + '</div>' + seaRow(M, null, false);
    if (keys.length < 2) return h + '<p class="gw-msg">' + esc(t('cmpHint')) + '</p>';
    const ps = keys.map((k, i) => ({ p: plOf(k), x: c.map.get(k), col: CMPC[i] }));
    const mx = Math.max.apply(null, [1].concat(ps.map((o) => (o.x ? o.x.v : 0))));
    h += '<div class="sc-cr">' + ps.map((o) =>
      '<button type="button" class="sc-crow" data-ck="' + esc(o.p.key) + '"><i class="cmp-dot" style="background:' + o.col + '"></i><span class="who">' + av(o.p, 24) + '<b>' + esc(o.p.name) + '</b>' + goneB(o.p) + '</span><span class="v mono">' + (o.x ? fmtC(o.x.v) : '–') + '</span>' +
      '<span class="r">' + (o.x ? (o.x.r <= 3 ? '<i class="pw-medal">' + MEDAL[o.x.r - 1] + '</i> ' : '') + esc(t('rkA') + ': ' + t('rank', { r: o.x.r, n: c.n })) + (kShort(M, c, o.x) ? ' · <b class="sc-kb">' + esc(t('rkK') + ': ' + (kInfo(M, c, o.x).out ? t('rkOut') : t('rkKv', { r: kInfo(M, c, o.x).r }))) + '</b>' : '') + (o.x.l ? ' · ' + dl(o.x.v, o.x.l) : '') : esc(o.p.stub ? t('dlgNotIn', { n: D.season }) : t(c.zero ? 'dlgNoYet' : (isRk(M) ? 'dlgNoT' : 'dlgNo')))) + '</span>' +
      '<span class="b" aria-hidden="true"><i style="width:' + (o.x ? Math.max(1.5, o.x.v / mx * 100).toFixed(1) : 0) + '%;background:' + o.col + '"></i></span></button>').join('') + '</div>';
    if (M.nd && ps.some((o) => o.x && o.x.d)) {
      const dm = Math.max.apply(null, [1].concat(ps.map((o) => (o.x && o.x.d ? Math.max.apply(null, o.x.d) : 0))));
      h += '<h3 class="sc-h3">' + esc(t(M.ed ? 'dlgDaysE' : 'dlgDays')) + '</h3><div class="sc-cd" style="grid-template-columns:repeat(' + M.nd + ',minmax(0,1fr))" role="group" aria-label="' + esc(t(M.ed ? 'dlgDaysE' : 'dlgDays')) + '">' +
        Array.from({ length: M.nd }, (_, i) => { const dv = (o) => (o.x && o.x.d ? o.x.d[i] : 0), [B0, B1] = dayBtn(M, i, ps.map((o) => o.p.name + ' ' + (dv(o) ? fmtC(dv(o)) : '–')).join(', '));
          return B0 + '<span class="bs" aria-hidden="true">' + ps.map((o) => '<i style="height:' + (dv(o) > 0 ? Math.max(2, dv(o) / dm * 100).toFixed(1) : 0) + '%;background:' + o.col + '"></i>').join('') + '</span><span class="pw-dn">' + esc(edLabel(M, i)) + '</span>' + B1; }).join('') + '</div>' +
        (S.pd >= 0 && S.pd < M.nd && !dayOpen(M, S.pd) ? '<p class="sc-pdl"><b>' + esc(edLabel(M, S.pd)) + '</b>' + ps.map((o) => ({ o: o, v: o.x && o.x.d ? o.x.d[S.pd] : 0 })).sort((a, b) => b.v - a.v).map((q) => '<span><i class="cmp-dot" style="background:' + q.o.col + '"></i> ' + esc(q.o.p.name) + ' ' + (q.v ? fmtC(q.v) : '–') + '</span>').join('') + '</p>' : '');
    }
    h += '<h3 class="sc-h3">' + esc(t('sEvents')) + '<small>' + esc(seaT()) + '</small></h3><div class="sc-tw"><table class="sc-t sc-ct"><thead><tr><th scope="col">' + esc(t('cmpEvT')) + '</th>' +
      ps.map((o) => '<th scope="col"><span class="dn"><i class="cmp-dot" style="background:' + o.col + '"></i>' + esc(o.p.name) + goneB(o.p) + '</span></th>').join('') + '</tr></thead><tbody>' +
      MET.map((m) => { const cc = C[m.k], vs = ps.map((o) => cc.map.get(o.p.key)), best = Math.max.apply(null, vs.map((x) => (x ? x.v : -1))), many = vs.filter(Boolean).length > 1;
        return '<tr' + (m.k === S.metric ? ' class="cur"' : '') + '><td><button type="button" class="lb" data-m="' + m.k + '" aria-pressed="' + (m.k === S.metric) + '">' + ic(m.k) + '<span>' + esc(t('m_' + m.k)) + '</span></button></td>' +
          vs.map((x) => (x ? '<td class="mono' + (many && x.v === best ? ' best' : '') + '">' + fmtC(x.v) + '<small>' + esc(t('rkAs', { r: x.r })) + '</small>' + (kShort(m, cc, x) ? '<small class="sc-kb">' + esc(kShort(m, cc, x)) + '</small>' : '') + '</td>' : '<td class="na">–</td>')).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
    return h;
  }
  function renderPlayer() {
    if (!D || !C) return;
    const cmp = S.pm === 'compare';
    $('sBody').innerHTML = (cmp && S.full && S.tab === 'pl' ? '<p class="sc-note" role="status">' + esc(t('cmpMax')) + '</p>' : '') + (!ROSTER.length ? '<p class="gw-msg">' + esc(t('tbNone')) + '</p>' : cmp ? compareHtml() : singleHtml());
    S.full = false;
  }
  /* Tipp auf den Platz: in die Allianz-Ansicht, zur Liste mit diesem Mitglied (grün). a = Platz in der Allianz, k = Platz im Königreich, l = Platz in der Legion L */
  function rankGo(w, L) {
    const k = curPk(), c = C[S.metric], x = c.map.get(k); if (!x) return;
    resetSel(); S.hl = k; S.lg = w === 'l' ? L : 0;
    const kc = w === 'k' || c.hasK;   // Events mit Rangliste des Königreichs haben nur diese Liste
    if (kc) { S.kKey = dayKey(); S.kEd = (c.M.ed || c.kd) && x.kb ? x.ki : -1; S.kAll = true; }
    else S.topAll = viewC().rows.findIndex((y) => y.p.key === k) >= 10;
    setTab('all'); renderChange(); balanceCols();   // die Legion kann gewechselt haben
    const host = $(kc ? 'kBody' : 'tBody'), row = host.querySelector('[data-k].on');
    if (row) go(row, 'center'); else go($(kc ? 'kCard' : 'dCard'));
  }
  function toCard() {
    const el = $('sCard'), r = el.getBoundingClientRect();
    if (r.top < 0 || r.top > window.innerHeight * 0.55) el.scrollIntoView({ block: 'start', behavior: window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }
  function toggleCmp(k) {
    const i = S.cmp.indexOf(k);
    if (i >= 0) S.cmp.splice(i, 1); else if (S.cmp.length < 5) S.cmp.push(k); else { $('srLive').textContent = t('cmpMax'); return false; }
    renderPlayer(); renderTop(); return true;
  }
  function selectPlayer(k) {
    if (!byKey(k)) return;
    S.hl = '';
    if (S.tab === 'all') {            /* aus der Allianz-Ansicht: zum Spieler springen */
      if (S.pm === 'compare') { if (S.cmp.indexOf(k) < 0) { if (S.cmp.length < 5) S.cmp.push(k); else S.full = true; } }
      else S.pk = k;
      setTab('pl'); return;
    }
    if (S.pm === 'compare') { if (toggleCmp(k)) toCard(); return; }
    S.pk = k; renderPlayer(); renderTop(); toCard();
  }

  /* ---------- Spieler wählen (Dialog) ---------- */
  let GM = 'single';
  function showDlg(dlg) { if (dlg.open) return; if (typeof dlg.showModal === 'function') { try { dlg.showModal(); return; } catch (e) { /* weiter */ } } dlg.setAttribute('open', ''); dlg.classList.add('nomodal'); }
  /* after = was nach dem Schließen kommt; der Fokus geht zurück auf den Schalter (er kann inzwischen neu gebaut sein, deshalb über die id) */
  function hideDlg(dlg) {
    if (!dlg.open || dlg.classList.contains('out')) return;
    popOut(dlg, () => { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); const b = $(dlg.dataset.from) || $('evBtn'); b.focus({ preventScroll: true }); });
  }
  function renderPicker() {
    const q = flat($('gdQ').value), c = C[S.metric], sel = GM === 'compare' ? S.cmp : [curPk()], full = GM === 'compare' && S.cmp.length >= 5;
    const hit = (p) => !q || flat(p.name).indexOf(q) >= 0;
    const row = (p, x) => { const on = sel.indexOf(p.key) >= 0;
      return '<button type="button" class="gw-row' + (on ? ' on' : '') + '" data-k="' + esc(p.key) + '" aria-pressed="' + on + '"' + (full && !on ? ' disabled' : '') + '><span class="gw-rk mono">' + (x ? (x.r <= 3 ? '<i class="pw-medal">' + MEDAL[x.r - 1] + '</i>' : x.r) : '') + '</span>' + av(p, 28) + '<span class="gw-rn">' + nmB(p) + '</span><span class="gw-rv mono' + (x ? '' : ' na') + '">' + (x ? fmtC(x.v) : '–') + '</span></button>'; };
    const withV = c.rows.filter((x) => hit(x.p)), none = ROSTER.filter((p) => !c.map.has(p.key) && hit(p)).sort(byName);
    let h = withV.map((x) => row(x.p, x)).join('');
    if (none.length) h += '<h3 class="sc-h3 pk-sub">' + esc(t('pkNone')) + '<small>' + none.length + '</small></h3>' + none.map((p) => row(p, null)).join('');
    const l = $('gdB'), top = l.scrollTop; l.innerHTML = h || '<p class="gw-msg">' + esc(t('pkNoHit')) + '</p>'; l.scrollTop = top;
    $('gdN').textContent = t('pkSel', { a: S.cmp.length, b: 5 });
  }
  function openPicker(btn) {
    GM = S.pm;
    $('gdT').textContent = t('pkT', { tag: tag() }); $('gdX').setAttribute('aria-label', t('dlgClose')); $('gdQ').value = ''; $('gdQ').setAttribute('placeholder', t('tbQ')); $('gdQ').setAttribute('aria-label', t('tbQ'));
    $('gdD').textContent = t('pkDone'); $('gdF').hidden = GM !== 'compare';
    const dlg = $('gDlg'); clearTimeout(popT.get(dlg)); dlg.classList.remove('in', 'out'); dlg.dataset.from = btn.id;
    renderPicker(); showDlg(dlg); $('gdB').scrollTop = 0; popFrom(dlg, btn);
  }

  function bindBar() {
    $('evBtn').addEventListener('click', () => evOpen(!evIsOpen(), false));
    $('evBtn').addEventListener('keydown', (ev) => { if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); evOpen(true); } });
    $('evMenu').addEventListener('click', (ev) => { const o = ev.target.closest('li[data-m]'); if (!o) return; evOpen(false, true); if (o.dataset.m !== S.metric) setMetric(o.dataset.m); });
    $('evMenu').addEventListener('keydown', (ev) => {
      const li = Array.from($('evMenu').children), i = li.indexOf(document.activeElement);
      if (ev.key === 'ArrowDown') { ev.preventDefault(); li[(i + 1) % li.length].focus(); }
      else if (ev.key === 'ArrowUp') { ev.preventDefault(); li[(i - 1 + li.length) % li.length].focus(); }
      else if (ev.key === 'Home') { ev.preventDefault(); li[0].focus(); }
      else if (ev.key === 'End') { ev.preventDefault(); li[li.length - 1].focus(); }
      else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); if (li[i]) { const m = li[i].dataset.m; evOpen(false, true); if (m !== S.metric) setMetric(m); } }
      else if (ev.key === 'Escape') { ev.preventDefault(); evOpen(false, true); }
      else if (ev.key === 'Tab') evOpen(false, false);
    });
    document.addEventListener('click', (ev) => { if (evIsOpen() && !ev.target.closest('.ev-ps')) evOpen(false, false); });
    $('vt').addEventListener('click', (ev) => { const b = ev.target.closest('button[data-t]'); if (b) { S.hl = ''; setTab(b.dataset.t); } });
    $('plSeg').addEventListener('click', (ev) => { const b = ev.target.closest('button[data-p]'); if (b) setMode(b.dataset.p); });
    $('sBody').addEventListener('click', (ev) => {
      const op = ev.target.closest('#sChg,#cAdd'); if (op) { openPicker(op); return; }
      const x = ev.target.closest('.sc-cx'); if (x) { toggleCmp(x.dataset.k); return; }
      const sB = $('sBody'), rk = ev.target.closest('[data-rk]'); if (rk) { rankGo(rk.dataset.rk, +rk.dataset.lg); return; }
      const pd = ev.target.closest('[data-pd]'); if (pd) { S.pd = S.pd === +pd.dataset.pd ? -1 : +pd.dataset.pd; keepFocus(sB, renderPlayer); glideIn(); return; }
      const se = ev.target.closest('[data-sea]'); if (se) { S.pk = curPk(); keepFocus(sB, () => setSeason(+se.dataset.sea)); return; }
      const ck = ev.target.closest('[data-ck]'); if (ck) { S.pk = ck.dataset.ck; setMode('single'); toCard(); return; }
      const e = ev.target.closest('button[data-m]'); if (e) { if (e.dataset.m !== S.metric) keepFocus(sB, () => setMetric(e.dataset.m)); toCard(); }
    });
    $('gdQ').addEventListener('input', renderPicker);
    $('gdB').addEventListener('click', (ev) => {
      const b = ev.target.closest('.gw-row[data-k]'); if (!b || b.disabled) return;
      if (GM === 'compare') { toggleCmp(b.dataset.k); renderPicker(); } else { S.pk = b.dataset.k; renderPlayer(); renderTop(); hideDlg($('gDlg')); }
    });
    $('gdX').addEventListener('click', () => hideDlg($('gDlg'))); $('gdD').addEventListener('click', () => hideDlg($('gDlg')));
    $('gDlg').addEventListener('click', (ev) => { if (ev.target === $('gDlg')) hideDlg($('gDlg')); });
    $('gDlg').addEventListener('cancel', (ev) => { ev.preventDefault(); hideDlg($('gDlg')); });   // Esc und Zurück-Geste
  }

