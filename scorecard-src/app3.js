
  /* ---------- Anzeige ---------- */
  const byName = (a, b) => cmpS(flat(a.name), flat(b.name)) || cmpS(a.name, b.name);
  const goneB = (p) => (p.gone ? '<span class="sc-gone" title="' + esc(t('goneNote')) + '">' + esc(t('gone')) + '</span>' : '') + (p.ps === 'later' ? '<span class="sc-gone">' + esc(t('later')) + '</span>' : '');
  const nmB = (p) => '<span class="nm1">' + esc(p.name) + '</span>' + goneB(p);   // Name (kürzt sich bei Platzmangel) und Marke (bleibt ganz)
  const pct0 = (x) => Math.round(x * 100) + (LANG === 'en' ? '%' : NB + '%');
  const tag = () => '[' + (D ? D.alliance : 'EVO') + '] Momentum';
  /* Ranglisten gibt es erst seit der ersten erfassten Ausgabe: für ältere Seasons das sagen statt „noch nicht gespielt“ */
  const noneMsg = (c) => {
    let first = '';
    if (c.zero && !D.all && c.M.ext) ALL.SE.forEach((s) => { const d = s.ev && s.ev[c.M.k] && s.ev[c.M.k][0]; if (d && (!first || d < first)) first = d; });
    const old = first && Number.isFinite(D.stamp) && D.stamp < Date.parse(first + 'T00:00:00Z');
    return '<p class="gw-msg">' + esc(old ? t('noneOld', { d: dtf('dm', { day: 'numeric', month: 'short' }).format(new Date(first + 'T00:00:00Z')) }) : t(c.zero ? 'noneSea' : 'noneAll')) + '</p>';
  };
  function fitSel(n, vid) { const o = n.options[n.selectedIndex], v = $(vid); if (o && v) v.textContent = o.textContent; }
  function fillSel(id, opts, val) { const n = $(id), sig = JSON.stringify(opts); if (n.dataset.sig !== sig) { n.innerHTML = opts.map((o) => '<option value="' + esc(o[0]) + '">' + esc(o[1]) + '</option>').join(''); n.dataset.sig = sig; } n.value = val; }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { if (D && $('seaSel').options.length) fitSel($('seaSel'), 'seaV'); });

  function renderStatic() {
    document.documentElement.lang = LANG;
    $('howT').textContent = t('how'); $('retry').textContent = t('retry');
    $('boot').textContent = t('booting');
    document.querySelectorAll('#langG button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === LANG))); glideSync($('langG'), 'button[aria-pressed=true]');
    $('ally').textContent = 'By ' + tag();
    $('tHdT').textContent = t('topT'); $('cHdT').textContent = t('chT'); $('pHdT').textContent = t('paT'); $('hHdT').textContent = t('hiT');
    const open = !$('how').hidden; if (open && D) $('howB').innerHTML = t('how_h', { tag: tag(), sp: D.all ? t('spAll') : t('spSea', { n: D.season || '–' }), stand: Number.isFinite(D.stamp) ? fmtStamp(D.stamp) : '–' });
  }
  function renderBar() {
    const many = ALL.SE.length > 1;
    $('ctlSea').hidden = !many; $('bar').hidden = false;
    $('bar').setAttribute('aria-label', t('barAria'));
    $('lSea').textContent = t('lSea'); $('lEv').textContent = t('lEv'); $('lPl').textContent = t('lPl');
    fillSel('seaSel', [['all', t('seaAll')]].concat(ALL.SE.slice().reverse().map((x) => [String(x.n), seaName(x)])), D.all ? 'all' : String(D.season)); fitSel($('seaSel'), 'seaV');
    renderEv(); renderPl(); renderTab();
  }
  /* Zeitraum einer Season: Die Events wiederholen sich alle 28 Tage, Montag bis Sonntag (UTC); Season 25 beginnt am 7.12.2026, die übrigen folgen daraus.
     Passt der Stand des Exports nicht dazu (Rhythmus im Spiel geändert), steht wie früher nur der Stand da. */
  const SEA_ANCHOR = { n: 25, ms: Date.UTC(2026, 11, 7) }, SEA_LEN = 28 * 864e5;
  function seaName(x) {
    if (!Number.isFinite(x.stamp)) return t('sea', { n: x.n });
    const f = (ms) => dtf('dm', { day: 'numeric', month: 'short' }).format(new Date(ms)), a = SEA_ANCHOR.ms + (x.n - SEA_ANCHOR.n) * SEA_LEN;
    return x.stamp >= a && x.stamp < a + SEA_LEN + 7 * 864e5 ? t('sea', { n: x.n }) + ' · ' + f(a) + ' – ' + f(a + SEA_LEN - 864e5) : t('seaOpt', { n: x.n, d: f(x.stamp) });
  }
  /* the newest season is still running when a discipline has no points yet that the season before had (e.g. Mobilization not played yet) */
  function interim() {
    const i = D.all ? ALL.SE.length - 1 : ALL.SE.findIndex((x) => x.n === D.season); if (i < 1 || i !== ALL.SE.length - 1) return false;
    const cur = CS[ALL.SE[i].n].C, pv = CS[ALL.SE[i - 1].n].C; return MET.some((M) => cur[M.k].zero && !pv[M.k].zero);
  }

  /* Beschriftung einer Ausgabe: das Datum, sonst „–“ (bei den Events mit Ausgaben); bei Brawl „Tag n“ */
  const edLabel = (M, i) => { if (!M.ed) return t('day', { n: i + 1 }); const d = D.ev && D.ev[M.k] && D.ev[M.k][i]; return d ? dtf('dm', { day: 'numeric', month: 'short' }).format(new Date(d + 'T00:00:00Z')) : '–'; };
  /* Hinweis auf fehlende Ausgaben auch dann, wenn die Karte „im Königreich“ da ist */
  const partNote = (c) => { const M = c.M; if (!M.eds || D.all) return ''; const got = D.ev && D.ev[M.k] ? D.ev[M.k].length : 0; return got && got < M.eds ? '<p class="sc-note">' + esc(t('edPart', { n: got, m: M.eds })) + '</p>' : ''; };
  /* Tage, an denen die Werte entstanden sind (nur Events, deren Datum bekannt ist: Ausgaben aus Ranglisten, Kampfberichten und Export; Strongest Governor von–bis) */
  const evDays = (M) => {
    const a = !D.all && D.ev && D.ev[M.k]; if (!a || !a.length) return '';
    const f = (d) => dtf('dm', { day: 'numeric', month: 'short' }).format(new Date(d + 'T00:00:00Z')).replace(/ /g, '\u00a0');   // ein Datum bricht nicht um
    return M.k === 'gov' && a.length === 2 ? f(a[0]) + ' – ' + f(a[1]) : a.map(f).join(', ');
  };
  /* Events, die über die ganze Season laufen: solange sie läuft, ist der Wert ein Zwischenstand */
  const runNote = (c) => (c.M.run && c.n && !D.all && interim() ? '<p class="sc-note">' + esc(t('runNote')) + '</p>' : '');
  const isRk = (M) => !!(M.top || M.rk);   // Werte aus einer Rangliste des Königreichs: wer fehlt, war nicht in den Top 100 (nicht „ohne Teilnahme“)
  const topNote = (c) => { const M = c.M; if (!M.top) return ''; const got = D.ev && D.ev[M.k] ? D.ev[M.k].length : 0; return '<p class="sc-note">' + esc(t(M.k === 'castle' || M.k === 'vikings' ? 'top100c' : 'top100') + (M.eds && !D.all && got < M.eds ? ' ' + t('edPart', { n: got, m: M.eds }) : '')) + '</p>'; };
  /* Median der Top 100 im Königreich: eine Zahl oder die Spanne über die Ausgaben (je Ausgabe nicht mit der Summe der Allianz-Mitglieder vergleichbar) */
  const kmVals = (c) => (c.km ? c.km.filter((v) => v > 0) : []);
  const kmText = (c, sp) => { const a = kmVals(c), lo = Math.min.apply(null, a), hi = Math.max.apply(null, a); return lo === hi ? fmtC(lo) : fmtC(lo) + (sp ? ' – ' : '–') + fmtC(hi); };
  /* Säulen je Tag oder Ausgabe. Gibt es mindestens zwei mit Punkten, sind sie Schalter: Antippen zeigt die Liste darunter (Top 10 bzw. „EVO im Königreich“)
     für diesen Tag, noch einmal antippen wieder die Summe. Gold heißt wie überall: ausgewählt. */
  const dayKey = () => D.season + ':' + S.metric;
  const daySel = (c) => (D.all || !c.days ? -1 : c.hasK ? (S.kKey === dayKey() ? S.kEd : -1) : S.dKey === dayKey() ? S.dSel : -1);
  function daysHtml(c) {
    const E = c.M.ed ? 'E' : '', lb = (i) => edLabel(c.M, i);
    const mx = Math.max.apply(null, c.days.map((d) => d.sum)); if (!(mx > 0)) return '';
    const tap = c.days.filter((d) => d.sum > 0).length > 1, sel = tap ? daySel(c) : -1, ln = c.hasK ? t('kcT', { a: D.alliance }) : t('topT');
    const act = (d) => (E ? '' : t('active', { n: d.n }));
    return '<div class="pw-days all sc-days' + (c.days.length < 3 ? ' few' : '') + '" style="grid-template-columns:repeat(' + c.days.length + ',minmax(0,1fr))" ' + (tap ? 'role="group" aria-label="' + esc(t('daysT' + E)) + '"' : 'role="img" aria-label="' + esc(t('daysAlt' + E) + ': ' + c.days.map((d, i) => lb(i) + ' ' + fmtC(d.sum)).join(', ')) + '"') + '>' +
      c.days.map((d, i) => {
        const open = E && !(D.ev && D.ev[c.M.k] && D.ev[c.M.k][i]), b = tap && d.sum > 0;   /* open = Ausgabe noch nicht erfasst: kein „0“ */
        return (b ? '<button type="button" class="pw-d' + (i === sel ? ' on' : '') + '" data-d="' + i + '" aria-pressed="' + (i === sel) + '" aria-label="' + esc([lb(i), fmtC(d.sum), act(d)].filter(Boolean).join(', ')) + '">' : '<span class="pw-d">') +
          '<span class="pw-dv">' + (open ? '–' : fmtC(d.sum)) + '</span><span class="pw-col"><i class="pw-bar" style="height:' + (open ? 0 : Math.max(2, d.sum / mx * 100)).toFixed(1) + '%"></i></span><span class="pw-dn">' + esc(lb(i)) + '</span>' + (E ? '' : '<span class="pw-dd">' + esc(act(d)) + '</span>') + (b ? '</button>' : '</span>');
      }).join('') + '</div>' + (tap ? '<p class="sc-cap">' + esc(t('daysCap' + E, { l: ln })) + '</p>' + (sel >= 0 ? '<button type="button" class="es-pill sc-go" data-go="1">' + esc(t('daysGo', { l: ln, d: lb(sel) })) + ' ↓</button>' : '') : '');
  }

  /* Alle Seasons: Summe der Allianz je Season (statt je Tag / Ausgabe) */
  function seasonBars(c) {
    const ss = ALL.SE.map((s) => { const k = CS[s.n].C[c.M.k]; return { n: s.n, sum: k.sum, cnt: k.n }; });
    const mx = Math.max.apply(null, ss.map((x) => x.sum)); if (!(mx > 0)) return '';
    const best = ss.findIndex((x) => x.sum === mx);
    return '<h3 class="sc-h3">' + esc(t('daysTS')) + '</h3><div class="pw-days all sc-days" style="grid-template-columns:repeat(' + ss.length + ',minmax(0,1fr))" role="img" aria-label="' + esc(t('daysAltS') + ': ' + ss.map((x) => t('sea', { n: x.n }) + ' ' + fmtC(x.sum)).join(', ')) + '">' +
      ss.map((x, i) => '<span class="pw-d' + (i === best ? ' on' : '') + '"><span class="pw-dv">' + (x.sum > 0 ? fmtC(x.sum) : '–') + '</span><span class="pw-col"><i class="pw-bar" style="height:' + (x.sum > 0 ? Math.max(2, x.sum / mx * 100) : 0).toFixed(1) + '%"></i></span><span class="pw-dn">' + esc('S' + x.n) + '</span><span class="pw-dd">' + esc(t('active', { n: x.cnt })) + '</span></span>').join('') + '</div><p class="sc-cap">' + esc(t('daysCapS')) + '</p>';
  }

  let PL = null;
  const plotW = () => Math.max(300, Math.min(1180, Math.round($('dBody').clientWidth || 640)));   // 1 viewBox unit = 1 pixel, so the labels keep their size on a phone
  function plotSvg(c) {
    const rows = c.rows, W = plotW(), H = 250, L = 44, Rr = 8, T = 12, B = 16;
    const all = []; rows.forEach((x) => { all.push(x.v); if (x.l) all.push(x.l); });
    const lo = Math.min.apply(null, all), hi = Math.max.apply(null, all);
    let e0 = Math.floor(Math.log10(lo) + 1e-9), e1 = Math.ceil(Math.log10(hi) - 1e-9); if (e1 <= e0) e1 = e0 + 1;
    const f = (v) => Math.round(v * 10) / 10, lg = (v) => Math.log10(Math.max(v, Math.pow(10, e0)));
    const Y = (v) => T + (H - T - B) * (1 - (lg(v) - e0) / (e1 - e0));
    const step = (W - L - Rr) / rows.length, X = (i) => L + step * (i + 0.5);
    PL = { rows: rows, W: W, L: L, step: step, X: X };
    let g = '';
    for (let e = e0; e <= e1; e++) (e1 - e0 <= 3 ? [1, 2, 5] : [1]).forEach((m) => {
      const v = m * Math.pow(10, e); if (v < Math.pow(10, e0) * 0.999 || v > Math.pow(10, e1) * 1.001) return;
      const y = f(Y(v)); g += '<line class="gl" x1="' + L + '" x2="' + (W - Rr) + '" y1="' + y + '" y2="' + y + '"/><text x="' + (L - 6) + '" y="' + (y + 3.5) + '" text-anchor="end">' + fmtA(v) + '</text>';
    });
    let ln = '', hol = '', sol = '';
    rows.forEach((x, i) => {
      const cx = f(X(i)), y = f(Y(x.v));
      if (x.l) { const yl = f(Y(x.l)); ln += '<line class="cn ' + (x.v >= x.l ? 'up' : 'dn') + '" x1="' + cx + '" x2="' + cx + '" y1="' + yl + '" y2="' + y + '"/>'; hol += '<circle class="lc" cx="' + cx + '" cy="' + yl + '" r="2.4"/>'; }
      sol += '<circle class="dc" cx="' + cx + '" cy="' + y + '" r="3"/>';
    });
    const ym = f(Y(c.med));
    const md = '<line class="md" x1="' + L + '" x2="' + (W - Rr) + '" y1="' + ym + '" y2="' + ym + '"/>', mdT = '<text class="md" x="' + (W - Rr) + '" y="' + (ym - 5) + '" text-anchor="end">' + esc(t('legMed')) + ' ' + fmtC(c.med) + '</text>';
    const ax = '<text x="' + L + '" y="' + (H + 2) + '">1</text><text x="' + (W - Rr) + '" y="' + (H + 2) + '" text-anchor="end">' + rows.length + '</text>';
    const sw = (cls, inner) => '<svg viewBox="0 0 18 12" aria-hidden="true">' + inner + '</svg>';
    const leg = '<div class="sc-leg" aria-hidden="true"><span>' + sw('', '<circle class="dc" cx="9" cy="6" r="3"/>') + esc(t(D.all ? 'legSum' : 'legCur')) + '</span>' +
      (c.lastN ? '<span>' + sw('', '<circle class="lc" cx="9" cy="6" r="2.6"/>') + esc(t('legPrev')) + '</span><span>' + sw('', '<line class="up" x1="9" x2="9" y1="0" y2="12"/>') + esc(t('legUp')) + '</span><span>' + sw('', '<line class="dn" x1="9" x2="9" y1="0" y2="12"/>') + esc(t('legDn')) + '</span>' : '') +
      '<span>' + sw('', '<line class="md" x1="0" x2="18" y1="6" y2="6"/>') + esc(t('legMed')) + '</span></div>';
    return '<svg class="sc-sv" viewBox="0 0 ' + W + ' ' + (H + 6) + '" role="img" aria-label="' + esc(t('plotAlt')) + '">' + g + '<rect class="hi" id="plotHi" x="0" y="' + T + '" width="' + f(step) + '" height="' + (H - T - B) + '" visibility="hidden"/>' + ln + md + hol + sol + mdT + ax + '</svg><div class="sc-tip" id="plotTip" hidden></div>' + leg + '<p class="sc-cap">' + esc(t('plotCap')) + '</p>';
  }

  function renderDetail() {
    const c = C[S.metric];
    $('dHdT').innerHTML = '<span class="ev">' + ic(c.M.k) + esc(c.M.n) + '</span>'; $('dHdS').textContent = D.all ? t('seaAll') : D.season ? t('sea', { n: D.season }) + (evDays(c.M) ? '\n' + evDays(c.M) : '') : '';
    if (!c.n) { $('dBody').innerHTML = noneMsg(c); PL = null; return; }
    const prev = (v) => (v != null && c.lastN ? t('stPrev', { v: fmtC(v) }) : '');
    const st = [[t('stSum'), fmtC(c.sum), prev(c.lastN ? c.lastSum : null)], [t('stN'), String(c.n), t('stOf', { n: ROSTER.length })], [t('stMed'), fmtC(c.med), prev(c.lmed)],
      ].concat([[t('stAvg'), fmtC(c.avg), prev(c.lavg)], [t('stTop'), fmtP(c.top * 100), t('stTopS')], [t('stBest'), fmtC(c.best.v), c.best.p.name]]);
    $('dBody').innerHTML = '<dl class="sc-stats">' + st.map((s) => '<div><dt>' + esc(s[0]) + '</dt><dd>' + esc(s[1]) + (s[2] ? '<small>' + esc(s[2]) + '</small>' : '') + '</dd></div>').join('') + '</dl>' +
      (c.hasK ? partNote(c) : topNote(c)) + runNote(c) + (D.all ? seasonBars(c) : c.days ? '<h3 class="sc-h3">' + esc(t('daysT' + (c.M.ed ? 'E' : ''))) + '</h3>' + daysHtml(c) : '') +
      '<h3 class="sc-h3">' + esc(t('plotT')) + '<small>' + c.n + '</small></h3><div class="sc-plot" id="plotW">' + plotSvg(c) + '</div>';
  }

  function renderTop() {
    const c = C[S.metric], day = c.hasK ? -1 : daySel(c); $('tHdS').textContent = c.M.n + (day >= 0 ? ' · ' + edLabel(c.M, day) : '');
    $('tCard2').hidden = c.hasK;   // Events mit Königreich-Platz: „EVO im Königreich“ steht an dieser Stelle (sonst zweimal fast dieselbe Liste)
    if (!c.n || c.hasK) { $('tBody').innerHTML = ''; return; }
    let rows = c.rows;
    if (day >= 0) { rows = c.rows.filter((x) => x.d && x.d[day] > 0).map((x) => ({ p: x.p, v: x.d[day], l: null })).sort((a, b) => b.v - a.v || cmpS(a.p.name, b.p.name)); rows.forEach((x, i) => { x.r = i && rows[i - 1].v === x.v ? rows[i - 1].r : i + 1; }); }   /* ein Tag: eigene Reihenfolge, ohne Vergleich zum Zyklus davor */
    const list = S.topAll ? rows : rows.slice(0, 10), mx = rows.length ? rows[0].v : 1, hasL = rows.some((x) => x.l);
    let h = list.map((x) => '<button type="button" class="gw-row' + (selOn(x.p.key) ? ' on' : '') + '" data-k="' + esc(x.p.key) + '"' + (S.tab === 'pl' ? ' aria-pressed="' + selOn(x.p.key) + '"' : '') + '><span class="gw-rk mono">' + (x.r <= 3 ? '<i class="pw-medal">' + MEDAL[x.r - 1] + '</i>' : x.r) + '</span>' + av(x.p, 28) +
      '<span class="gw-rn">' + nmB(x.p) + '</span><span class="gw-rv mono">' + fmtC(x.v) + '</span>' + (dl(x.v, x.l) || (hasL ? '<span class="sc-dl"></span>' : '')) +
      '<i class="gw-bar" style="width:calc((100% - 92px)*' + (x.v / mx).toFixed(4) + ')"></i></button>').join('');
    if (rows.length > 10) h += '<button type="button" class="gw-more" id="topMore" aria-expanded="' + S.topAll + '"><span>' + esc(S.topAll ? t('topLess') : t('topAll', { n: rows.length })) + '</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>';
    $('tBody').innerHTML = (day >= 0 ? '<button type="button" class="es-pill on sc-dx" data-dx="1" aria-label="' + esc(edLabel(c.M, day) + ': ' + t('daysSum')) + '">' + esc(edLabel(c.M, day)) + ' <span aria-hidden="true">✕</span></button>' : '') + h;
  }

  /* EVO im Königreich: Platz der Mitglieder in der Rangliste des Königreichs (nur Events mit Königreich-Platz), je Ausgabe */
  function kcEds(c) {
    const M = c.M; let n = 1;
    if (M.ed) { n = ((D.ev && D.ev[M.k]) || []).length; if (!n) c.rows.forEach((x) => { if (x.kr && x.kr.length > n) n = x.kr.length; }); }   /* so viele Ausgaben wie Termine bekannt sind */
    const out = [];
    for (let i = 0; i < n; i++) out.push(c.rows.filter((x) => x.kr && x.kr[i] > 0).map((x) => ({ x: x, r: x.kr[i], v: M.ed ? (x.d && x.d[i]) || 0 : x.v })).sort((a, b) => a.r - b.r || cmpS(a.x.p.name, b.x.p.name)));
    return out;
  }
  function renderKc() {
    const c = C[S.metric], card = $('kCard'); card.hidden = !c.hasK;
    if (!c.hasK) return;
    const key = dayKey(); if (S.kKey !== key) { S.kKey = key; S.kEd = -1; S.kAll = false; }
    $('kHdT').textContent = t('kcT', { a: D.alliance }); $('kHdS').textContent = c.M.n + ' · ' + t('sea', { n: D.season });
    const eds = kcEds(c); let ed = S.kEd;
    if (ed < 0 || ed >= eds.length) { ed = eds.length - 1; for (let i = eds.length - 1; i >= 0; i--) if (eds[i].length) { ed = i; break; } }
    const rows = eds[ed] || [], best = rows[0];
    let h = c.M.ed && eds.length > 1 ? '<div class="gw-seg sc-keds" role="group" aria-label="' + esc(t('kcEd')) + '">' + eds.map((r, i) => '<button type="button" class="es-pill' + (i === ed ? ' on' : '') + '" data-e="' + i + '" aria-pressed="' + (i === ed) + '">' + esc(edLabel(c.M, i)) + '</button>').join('') + '</div>' : '';
    const km = c.km && c.km[ed] > 0 ? c.km[ed] : 0;
    h += '<dl class="sc-stats sc-kst' + (km ? ' n3' : '') + '"><div><dt>' + esc(t('kcN', { a: D.alliance })) + '</dt><dd>' + rows.length + '<small>' + esc(t('kcNs')) + '</small></dd></div>' +
      (best ? '<div><dt>' + esc(t('kcBest')) + '</dt><dd>' + best.r + '<small>' + esc(best.x.p.name) + '</small></dd></div>' : '') +
      (km ? '<div><dt>' + esc(t('stKMed')) + '</dt><dd>' + fmtC(km) + '<small>' + esc(t('stKMedS')) + '</small></dd></div>' : '') + '</dl>';
    if (!rows.length) h += '<p class="gw-msg">' + esc(t('kcNone', { a: D.alliance })) + '</p>';
    else {
      const list = S.kAll ? rows : rows.slice(0, 10), mx = Math.max.apply(null, rows.map((y) => y.v)) || 1;
      h += '<div class="sc-top">' + list.map((y) => '<button type="button" class="gw-row" data-k="' + esc(y.x.p.key) + '"><span class="gw-rk mono">' + (y.r <= 3 ? '<i class="pw-medal">' + MEDAL[y.r - 1] + '</i>' : y.r) + '</span>' + av(y.x.p, 28) +
        '<span class="gw-rn">' + nmB(y.x.p) + '</span><span class="gw-rv mono">' + fmtC(y.v) + '</span><i class="gw-bar" style="width:calc((100% - 92px)*' + (y.v / mx).toFixed(4) + ')"></i></button>').join('') +
        (rows.length > 10 ? '<button type="button" class="gw-more" id="kMore" aria-expanded="' + S.kAll + '"><span>' + esc(S.kAll ? t('topLess') : t('topAll', { n: rows.length })) + '</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>' : '') + '</div>';
    }
    $('kBody').innerHTML = h + '<p class="sc-note">' + esc(t(c.M.k === 'castle' || c.M.k === 'vikings' ? 'kcCap2' : 'kcCap', { tag: tag() })) + '</p>';
  }
  function renderChange() {
    const c = C[S.metric]; $('cCard2').hidden = !!D.all; if (D.all) return;   // Alle Seasons: kein Zyklus davor, die Karte entfällt
    $('cHdS').textContent = c.M.n;
    const both = c.rows.filter((x) => x.l);
    if (!c.n) { $('cBody').innerHTML = noneMsg(c); return; }
    if (!c.lastN) { $('cBody').innerHTML = '<p class="gw-msg">' + esc(t('chNone', { m: c.M.n })) + '</p>'; return; }
    if (both.length < 2) { $('cBody').innerHTML = '<p class="gw-msg">' + esc(t('chFew')) + '</p>'; return; }
    const diff = both.map((x) => ({ x: x, d: x.v - x.l })).sort((a, b) => b.d - a.d || cmpS(a.x.p.name, b.x.p.name));
    const ups = diff.filter((y) => y.d > 0).slice(0, 5), dns = diff.filter((y) => y.d < 0).slice(-5).reverse();
    const row = (y) => '<button type="button" class="sc-ch" data-k="' + esc(y.x.p.key) + '">' + av(y.x.p, 28) + '<span class="nm">' + esc(y.x.p.name) + '</span><span class="vv mono">' + sgn(y.d) + fmtC(Math.abs(y.d)) + '<small>' + fmtC(y.x.l) + ' → ' + fmtC(y.x.v) + '</small></span>' + dl(y.x.v, y.x.l) + '</button>';
    const col = (k, a) => '<div><h3 class="sc-h3">' + esc(t(k)) + '</h3>' + (a.length ? a.map(row).join('') : '<p class="gw-msg">' + esc(t('chNoneRow')) + '</p>') + '</div>';
    const extra = [c.neu ? t('chNew', { n: c.neu }) : '', c.gone ? t('chGone', { n: c.gone }) : ''].filter(Boolean);
    $('cBody').innerHTML = '<div class="sc-two">' + col('chUp', ups) + col('chDn', dns) + '</div><p class="sc-note">' + esc(t('chNote') + (extra.length ? ' ' + extra.join(' · ') + '.' : '')) + '</p>';
  }

  function renderHist() {
    const k = S.metric, rows = ALL.SE.slice().reverse().map((s) => ({ s: s, c: CS[s.n].C[k] }));
    $('hCard').hidden = ALL.SE.length < 2; if (ALL.SE.length < 2) return;
    $('hHdS').textContent = C[k].M.n;
    const mx = Math.max.apply(null, rows.map((r) => r.c.sum)) || 1;
    $('hBody').innerHTML = '<div class="sc-hl">' + rows.map((r) => {
      const c = r.c, on = r.s.n === D.season, sn = t('sea', { n: r.s.n });
      return '<button type="button" class="sc-hr' + (on ? ' on' : '') + '" data-n="' + r.s.n + '" aria-pressed="' + on + '" aria-label="' + esc(sn + ': ' + (c.n ? fmtC(c.sum) + ', ' + t('kN', { n: c.n }) : t('kNone'))) + '">' +
        '<span class="hn"><b>' + esc(sn) + '</b><small>' + esc(c.n ? t('kN', { n: c.n }) : t('kNone')) + '</small></span><span class="hv mono">' + (c.n ? fmtC(c.sum) : '–') + '</span><span class="hd">' + (c.n ? dl(c.sum, c.lastSum) : '') + '</span>' +
        '<span class="hb" aria-hidden="true"><i style="width:' + (c.n ? Math.max(1.5, c.sum / mx * 100).toFixed(1) : 0) + '%"></i></span></button>';
    }).join('') + '</div><p class="sc-cap">' + esc(t('hiCap')) + '</p>';
  }

  function renderPart() {
    const c = C[S.metric], N = ROSTER.length;
    $('pHdS').textContent = N + ' ' + t('view');
    const row = (M) => { const k = C[M.k]; return '<div class="sc-pr" data-on="' + (M.k === S.metric ? 1 : 0) + '"><div class="sc-prh"><span class="sc-pn1">' + ic(M.k) + '<span>' + esc(t('m_' + M.k)) + '</span></span>' +
      (k.zero ? '<b class="z">' + esc(t('kNone')) + '</b>' : '<b class="mono"><span>' + (N === 100 ? '' : k.n) + '</span><span>' + pct0(N ? k.n / N : 0) + '</span></b>') + '</div><div class="sc-prb" aria-hidden="true"><i style="width:' + (N ? (k.n / N * 100).toFixed(1) : 0) + '%"></i></div></div>'; };
    let h = '<div class="sc-prs">' + MET.filter((M) => !isRk(M)).map(row).join('') + '</div><h3 class="sc-h3">' + esc(t('paR')) + '</h3><div class="sc-prs">' + MET.filter(isRk).map(row).join('') + '</div><p class="sc-cap">' + esc(t('paRs')) + '</p>';
    const non = ROSTER.filter((p) => !(p.m[S.metric] && p.m[S.metric].t > 0)).sort(byName);
    if (c.zero) { $('pBody').innerHTML = h + noneMsg(c); return; }
    const hd = esc(t(isRk(c.M) ? 'paNoneT' : 'paNone', { m: c.M.n })) + '<small>' + non.length + '</small>';
    /* Liste immer eingeklappt; einmal geöffnet, bleibt sie beim Wechsel des Events offen */
    h += non.length ? '<details class="sc-fold"' + (S.nonOpen ? ' open' : '') + '><summary class="sc-h3">' + hd + '</summary><ul class="sc-chips">' + non.map((p) => '<li><button type="button" data-k="' + esc(p.key) + '">' + av(p, 24) + '<span>' + esc(p.name) + '</span>' + (p.gone ? '<span class="sc-gone">' + esc(t('gone')) + '</span>' : '') + '</button></li>').join('') + '</ul></details>'
      : '<h3 class="sc-h3">' + hd + '</h3><p class="gw-msg">' + esc(t('paAll')) + '</p>';
    $('pBody').innerHTML = h;
  }

  /* ---------- Spielerkarte ---------- */
  /* Platz im Königreich (Rangliste des ganzen Königreichs, auch gegen andere Allianzen) – getrennt vom Platz in der Allianz.
     null = für dieses Event gibt es keine Königreich-Rangliste; { na } = noch nicht erfasst; { out } = nicht in den Top 100; sonst { r, i } = bester Platz und Ausgabe */
  function kInfo(M, c, x) {
    if (!c.hasK) return M.top ? { na: true } : null;
    if (!x || !x.kb) return { out: true };
    return { r: x.kb, i: x.ki };
  }
  const kShort = (M, c, x) => { const k = kInfo(M, c, x); return !k || k.na ? '' : k.out ? t('rkKo') : t('rkKs', { r: k.r }); };
  function rankTiles(M, c, x) {
    const k = kInfo(M, c, x);
    const kv = !k || k.na ? '<b>–</b><small>' + esc(t('rkNaS')) + '</small>'
      : k.out ? '<b>' + esc(t('rkOut')) + '</b><small>' + esc(t('rkOutS')) + '</small>'
      : '<b>' + esc(t('rkKv', { r: k.r })) + '</b><small>' + esc(M.ed && x.d ? t('rkBest', { e: edLabel(M, k.i) }) : t('rkTop')) + '</small>';
    const al = '<div><span>' + esc(t('rkA')) + '</span><b>' + (x.r <= 3 ? '<i class="pw-medal">' + MEDAL[x.r - 1] + '</i> ' : '') + esc(t('rank', { r: x.r, n: c.n })) + '</b><small>' + esc(t('rkAsub')) + '</small></div>';
    if (D.all || !k) return '<div class="sc-rk one">' + al + '</div>';
    return '<div class="sc-rk">' + al +
      '<div class="' + (k && k.r ? 'is-k' : '') + '"><span>' + esc(t('rkK')) + '</span>' + kv + '</div></div>';
  }
  /* the same member in every season (rank within that season's roster, in the chosen view) */
  function histStrip(p, M) {
    if (ALL.SE.length < 2) return '';
    const cells = ALL.SE.slice(-6).map((s) => {
      const c = CS[s.n].C[M.k], x = c.map.get(p.key);
      return '<span class="sc-hc' + (s.n === D.season ? ' on' : '') + '"><b>S' + s.n + '</b><span class="mono">' + (x ? fmtC(x.v) : '–') + '</span><small>' + (x ? esc(t('rkAs', { r: x.r })) : NB) + '</small>' + (x && x.kb ? '<small class="sc-kb">' + esc(t('rkKs', { r: x.kb })) + '</small>' : '') + '</span>';
    });
    return '<h4 class="sc-h3">' + esc(t('hiT')) + '</h4><div class="sc-hs">' + cells.join('') + '</div>';
  }
  function metricBlock(p, M) {
    const c = C[M.k], x = c.map.get(p.key), m = p.m[M.k], h = '<section class="sc-pm"><h3>' + ic(M.k) + '<span>' + esc(M.n) + '</span></h3>';
    if (!x) return h + '<p class="gw-msg">' + (c.zero ? esc(t('dlgNoYet')) : esc(t(isRk(M) ? 'dlgNoT' : 'dlgNo')) + (m && m.l > 0 ? ' ' + esc(t('dlgWas', { v: fmtC(m.l) })) : '')) + '</p>' + histStrip(p, M) + '</section>';
    const pos = (v) => (c.p95 > c.p5 ? Math.max(0, Math.min(100, (v - c.p5) / (c.p95 - c.p5) * 100)) : 50);
    const q1 = pos(c.q1), q3 = pos(c.q3);
    let o = h + '<div class="gw-big"><b class="mono" title="' + fmtF(x.v) + '">' + fmtC(x.v) + '</b></div>' + rankTiles(M, c, x);
    if (x.l || !D.all) o += '<p class="gw-sub">' + (x.l ? dl(x.v, x.l) + ' <b class="mono">' + sgn(x.v - x.l) + fmtC(Math.abs(x.v - x.l)) + '</b> · ' + esc(t('vsPrev')) + ': ' + fmtC(x.l) : esc(t(!c.lastN ? 'dlgNoCmp' : isRk(M) ? 'dlgNoPrevT' : 'dlgNoPrev'))) + '</p>' + (x.l ? runNote(c) : '');
    o += '<div class="gw-rt" aria-hidden="true"><i class="gw-rb" style="left:' + q1.toFixed(1) + '%;width:' + Math.max(0, q3 - q1).toFixed(1) + '%"></i><i class="gw-rm" style="left:' + pos(c.med).toFixed(1) + '%"></i><i class="gw-rp" style="left:' + pos(x.v).toFixed(1) + '%"></i></div>';
    o += '<p class="gw-rl">' + esc(t('dlgMed', { v: fmtC(c.med) }) + ' · ' + t('dlgMid', { a: fmtC(c.q1), b: fmtC(c.q3) })) + '</p>';
    if (kmVals(c).length) o += '<p class="gw-rl sc-kml">' + esc(kmVals(c).length > 1 ? t('dlgKMedE', { v: kmText(c, true) }) : t('dlgKMed', { v: kmText(c, true) })) + '</p>';
    if (M.nd && x.d) {
      const mx = Math.max.apply(null, x.d.concat(c.days.map((d) => d.med), c.km || [])) || 1;
      o += '<h4 class="sc-h3">' + esc(t(M.ed ? 'dlgDaysE' : 'dlgDays')) + '</h4><div class="pw-days all" style="grid-template-columns:repeat(' + M.nd + ',minmax(0,1fr))">' +
        x.d.map((v, i) => '<span class="pw-d"><span class="pw-dv">' + (v ? fmtC(v) : '–') + '</span><span class="pw-col"><i class="pw-bar" style="height:' + (v / mx * 100).toFixed(1) + '%"></i>' + (c.days[i].med ? '<i class="pw-md" style="bottom:' + (c.days[i].med / mx * 100).toFixed(1) + '%"></i>' : '') + (c.km && c.km[i] > 0 ? '<i class="pw-km" style="bottom:' + (c.km[i] / mx * 100).toFixed(1) + '%"></i>' : '') + '</span><span class="pw-dn">' + esc(edLabel(M, i)) + '</span>' + (M.ed && x.kr ? '<span class="pw-dk" title="' + esc(x.kr[i] ? t('rkKs', { r: x.kr[i] }) : t('rkOut')) + '">' + (x.kr[i] ? '#' + x.kr[i] : '') + '</span>' : '') + '</span>').join('') + '</div><p class="sc-cap">' + esc(t(M.ed ? 'dlgMedDayE' : 'dlgMedDay')) + (kmVals(c).length ? ' · ' + esc(t('dlgKMedCap')) : '') + (M.ed && x.kr ? ' · ' + esc(t('rkCap')) : '') + '</p>';
    }
    return o + histStrip(p, M) + '</section>';
  }
