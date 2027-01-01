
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
  function renderStatic() {
    document.documentElement.lang = LANG;
    $('howT').textContent = t('how'); $('retry').textContent = t('retry');
    $('boot').textContent = t('booting');
    document.querySelectorAll('#langG button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.lang === LANG))); glideSync($('langG'), 'button[aria-pressed=true]');
    $('ally').textContent = 'By ' + tag();
    $('tHdT').textContent = t('topT'); $('cHdT').textContent = t('chT'); $('pHdT').textContent = t('paT');
    const open = !$('how').hidden; if (open && D) $('howB').innerHTML = t('how_h', { tag: tag(), sp: D.all ? t('spAll') : t('spSea', { n: D.season || '–' }), stand: Number.isFinite(D.stamp) ? fmtStamp(D.stamp) : '–' });
  }
  function renderBar() {
    $('lEv').textContent = t('lEv'); $('lPl').textContent = t('lPl');
    renderEv(); renderPl(); renderTab();
  }
  /* Zeitraum einer Season: Die Events wiederholen sich alle 28 Tage, Montag bis Sonntag (UTC); Season 25 beginnt am 7.12.2026, die übrigen folgen daraus.
     Passt der Stand des Exports nicht dazu (Rhythmus im Spiel geändert), steht nur der Stand da. */
  const SEA_ANCHOR = { n: 25, ms: Date.UTC(2026, 11, 7) }, SEA_LEN = 28 * 864e5;
  function seaSpan(from, to) {
    if (D.all || !Number.isFinite(D.stamp)) return '';
    const f = (ms) => dtf('dm', { day: 'numeric', month: 'short' }).format(new Date(ms)).replace(/ /g, NB), a = SEA_ANCHOR.ms + (D.season - SEA_ANCHOR.n) * SEA_LEN, x = a + (from || 0) * 864e5, y = a + (to == null ? SEA_LEN / 864e5 - 1 : to) * 864e5;
    return D.stamp >= a && D.stamp < a + SEA_LEN + 7 * 864e5 ? (x === y ? f(x) : f(x) + ' – ' + f(y)) : '';
  }
  /* Tage eines Events, wenn keine einzelnen bekannt sind: span in MET = fester Platz in der Season (erster und letzter Tag, 0 = Montag der ersten Woche).
     Ohne span bleibt das Datum weg: Der Zeitraum der ganzen Season wäre für ein kurzes Event falsch. */
  const evSpan = (M) => (M.span ? seaSpan(M.span[0], M.span[1]) : '');
  const lgT = () => (lgSel() ? t('lgN', { n: lgSel() }) : '');   // „Legion 1“ für die Unterzeilen der Karten, wenn eine gewählt ist
  const seaT = () => (D.all ? t('seaAll') : D.season ? t('sea', { n: D.season }).replace(/ /g, NB) : '');   // „Season 25“ bzw. „Alle Seasons“ für die Unterzeilen der Karten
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
    const a = M.only || (!D.all && D.ev && D.ev[M.k]); if (!a || !a.length) return '';
    const f = (d) => dtf('dm', { day: 'numeric', month: 'short' }).format(new Date(d + 'T00:00:00Z')).replace(/ /g, NB);   // ein Datum bricht nicht um
    return isRg(M) && a.length === 2 ? f(a[0]) + ' – ' + f(a[1]) : a.map(f).join(', ');
  };
  /* Events, die über die ganze Season laufen: solange sie läuft, ist der Wert ein Zwischenstand */
  const running = (c) => c.M.run || (c.M.kd && c.days && (c.live || !c.days[c.M.nd - 1].sum));   // Kingdom of Power: solange der letzte Vorbereitungstag fehlt oder noch läuft
  const runNote = (c) => (running(c) && c.n && !D.all && interim() ? '<p class="sc-note">' + esc(t('runNote')) + '</p>' : '');
  const isRk = (M) => !!(M.top || M.rk);   // Werte aus einer Rangliste des Königreichs: wer fehlt, war nicht in den Top 100 (nicht „ohne Teilnahme“)
  const isRkC = (c) => isRk(c.M) && !c.mix;   // gibt es Ausgaben ohne Platz im Königreich, heißt „fehlt“ nicht „nicht in den Top 100“
  const mixNote = (c) => (c.mix && !D.all ? '<p class="sc-note">' + esc(t('edMix', { e: c.nk.map((v, i) => (v ? edLabel(c.M, i) : '')).filter(Boolean).join(', ') })) + '</p>' : '');
  const topNote = (c) => { const M = c.M; if (!M.top) return ''; const got = D.ev && D.ev[M.k] ? D.ev[M.k].length : 0; return '<p class="sc-note">' + esc(t(M.k === 'castle' || M.k === 'vikings' ? 'top100c' : 'top100') + (M.eds && !D.all && got < M.eds ? ' ' + t('edPart', { n: got, m: M.eds }) : '')) + '</p>'; };
  /* Median der Top 100 im Königreich: eine Zahl oder die Spanne über die Ausgaben (je Ausgabe nicht mit der Summe der Allianz-Mitglieder vergleichbar) */
  const kmVals = (c) => (c.km ? c.km.filter((v) => v > 0) : []);
  const kmText = (c, sp) => { const a = kmVals(c), lo = Math.min.apply(null, a), hi = Math.max.apply(null, a); return lo === hi ? fmtC(lo) : fmtC(lo) + (sp ? ' – ' : '–') + fmtC(hi); };
  /* Säulen je Tag oder Ausgabe, mit Punkten sind sie Schalter: Antippen zeigt die Liste darunter (Top 10 bzw. „EVO im Königreich“)
     für diesen Tag, noch einmal antippen wieder die Summe. Grün heißt wie überall: ausgewählt. */
  const dayKey = () => D.season + ':' + S.metric;
  const daySel = (c) => (D.all || !c.days ? -1 : c.hasK ? (S.kKey === dayKey() ? S.kEd : -1) : S.dKey === dayKey() ? S.dSel : -1);
  function daysHtml(c) {
    const E = c.M.ed ? 'E' : '', lb = (i) => edLabel(c.M, i);
    const mx = Math.max.apply(null, c.days.map((d) => d.sum)); if (!(mx > 0)) return '';
    const sel = daySel(c), ln = c.hasK ? t('kcT', { a: D.alliance }) : t('topT');
    const act = (d) => (E ? '' : t('active', { n: d.n }));
    return '<div class="pw-days all sc-days' + (c.days.length < 3 ? ' few' : '') + '" style="grid-template-columns:repeat(' + c.days.length + ',minmax(0,1fr))" ' + 'role="group" aria-label="' + esc(t('daysT' + E)) + '">' +
      c.days.map((d, i) => {
        const open = E && !(D.ev && D.ev[c.M.k] && D.ev[c.M.k][i]), b = d.sum > 0;   /* open = Ausgabe noch nicht erfasst: kein „0“ */
        return (b ? '<button type="button" class="pw-d' + (i === sel ? ' on' : '') + '" data-d="' + i + '" aria-pressed="' + (i === sel) + '" aria-label="' + esc([lb(i), fmtC(d.sum), act(d)].filter(Boolean).join(', ')) + '">' : '<span class="pw-d">') +
          '<span class="pw-dv">' + (open ? '–' : fmtC(d.sum)) + '</span><span class="pw-col"><i class="pw-bar" style="height:' + (open ? 0 : Math.max(2, d.sum / mx * 100)).toFixed(1) + '%"></i></span><span class="pw-dn">' + esc(lb(i)) + '</span>' + (E ? '' : '<span class="pw-dd">' + esc(act(d)) + '</span>') + (b ? '</button>' : '</span>');
      }).join('') + '</div>' + (sel >= 0 ? '<button type="button" class="es-pill sc-go" data-go="1">' + esc(t('daysGo', { l: ln, d: lb(sel) })) + ' ↓</button>' : '');
  }

  /* Reihe der Seasons direkt unter der Überschrift des Events: S23 … Alle, darunter die Summe der Allianz oder (mit p) die Punkte und der Platz des Mitglieds.
     Ohne Punkte in der Season (oder Mitglied nicht dabei): blass und kein Schalter. val = false: nur die Namen (Vergleich). Höchstens die letzten fünf Seasons */
  function seaRow(M, p, val) {
    const SE = ALL.SE.slice(-5); if (ALL.SE.length < 2) return '';
    let all = 0; ALL.SE.forEach((s) => { const c = CS[s.n].C[M.k], x = p && c.map.get(p.key); all += p ? (x ? x.v : 0) : c.sum; });
    const cell = (n, name, short, v, r, extra, ok) => { const on = n === (D.all ? ALLSEA : D.season), B = ok || on ? 'button' : 'span', num = val === false ? '' : v > 0 ? fmtC(v) : '–';
      return '<' + B + (B === 'button' ? ' type="button" data-sea="' + n + '" aria-pressed="' + on + '" aria-label="' + esc(name + (val === false ? '' : ': ' + (v > 0 ? num + (r ? ', ' + r : '') + (extra ? ', ' + extra : '') : t('kNone')))) + '"' : '') + ' class="sc-hc' + (on ? ' on' : '') + (B === 'span' ? ' no' : '') + '"><b>' + esc(short) + '</b>' + (val === false ? '' : '<span class="mono">' + num + '</span>') + (p ? '<small>' + (r ? esc(r) : NB) + '</small>' : '') + '</' + B + '>'; };
    return '<div class="sc-hs" role="group" aria-label="' + esc(t('lSea')) + '" style="--n:' + (SE.length + 1) + '">' + SE.map((s) => { const c = CS[s.n].C[M.k], x = p && c.map.get(p.key);
      return cell(s.n, t('sea', { n: s.n }), 'S' + s.n, p ? (x ? x.v : 0) : c.sum, x ? t('rkS', { r: x.r }) : '', x && x.kb ? t('rkKs', { r: x.kb }) : '', c.n > 0 && (!p || CS[s.n].R.some((q) => q.key === p.key))); }).join('') + cell(ALLSEA, t('seaAll'), t('seaAllS'), all, '', '', true) + '</div>';
  }

  /* Legionen: Alle | Legion 1 | Legion 2, nur wenn das Event in der gezeigten Season die Legion kennt. Alles darunter zeigt dann nur diese Legion */
  function legRow(M) {
    const c = C[M.k]; if (!c.lgs) return '';
    const sel = lgSel(), gap = lgGap(c), days = (D.lg[M.k] || []).map((d) => dtf('dm', { day: 'numeric', month: 'short' }).format(new Date(d + 'T00:00:00Z')).replace(/ /g, NB)).join(', ');
    const cell = (L) => { const x = L ? legionC(M.k, L, D.season) : c, nm = L ? t('lgN', { n: L }) : t('seaAllS'), n = t('lgC', { n: x.n });
      return '<button type="button" class="sc-hc' + (sel === L ? ' on' : '') + '" data-lg="' + L + '" aria-pressed="' + (sel === L) + '" aria-label="' + esc(nm + ': ' + fmtC(x.sum) + ', ' + n) + '"><b>' + esc(nm) + '</b><span class="mono">' + fmtC(x.sum) + '</span><small>' + esc(n) + '</small></button>'; };
    return '<div class="sc-lg" role="group" aria-label="' + esc(t('lgG')) + '">' + [0, 1, 2].map(cell).join('') + '</div>' + (gap > 0 ? '<p class="sc-cap sc-lgn">' + esc(t('lgGap', { d: days, v: fmtC(gap) })) + '</p>' : '');
  }

  /* Alle Seasons: Summe der Allianz je Season (statt je Tag / Ausgabe) */
  function seasonBars(c) {
    const ss = ALL.SE.map((s) => { const k = c.L ? legionC(c.M.k, c.L, s.n) : CS[s.n].C[c.M.k]; return { n: s.n, sum: k.sum, cnt: k.n }; });
    const mx = Math.max.apply(null, ss.map((x) => x.sum)); if (!(mx > 0)) return '';
    return '<h3 class="sc-h3">' + esc(t('daysTS')) + '</h3><div class="pw-days all sc-days" style="grid-template-columns:repeat(' + ss.length + ',minmax(0,1fr))" role="group" aria-label="' + esc(t('daysTS')) + '">' +
      ss.map((x) => '<button type="button" class="pw-d" data-sea="' + x.n + '" aria-label="' + esc(t('sea', { n: x.n }) + ', ' + (x.cnt ? fmtC(x.sum) + ', ' + t('active', { n: x.cnt }) : t('kNone'))) + '"><span class="pw-dv">' + (x.sum > 0 ? fmtC(x.sum) : '–') + '</span><span class="pw-col"><i class="pw-bar" style="height:' + (x.sum > 0 ? Math.max(2, x.sum / mx * 100) : 0).toFixed(1) + '%"></i></span><span class="pw-dn">' + esc('S' + x.n) + '</span><span class="pw-dd">' + esc(t('active', { n: x.cnt })) + '</span></button>').join('') + '</div>';
  }

  /* Kachel mit einer Kennzahl. act = was der Tipp auslöst (statGo in app4.js) */
  const tile = (act, l, v, sub, x) => '<button type="button" class="sc-st" data-st="' + act + '"' + (x || '') + '><span class="k">' + esc(l) + '</span> <span class="v">' + esc(v) + '</span>' + (sub ? ' <small>' + esc(sub) + '</small>' : '') + '</button>';
  /* Name mit Bild und Wert, öffnet das Mitglied. Wer in der gezeigten Season nicht dabei ist, lässt sich nicht öffnen */
  const chip = (p, v) => { const B = byKey(p.key) ? 'button type="button" data-k="' + esc(p.key) + '"' : 'span'; return '<li><' + B + ' class="sc-chip' + (S.hl === p.key ? ' on' : '') + '">' + av(p, 30) + '<span class="cn">' + esc(p.name) + '</span>' + (p.gone ? '<span class="sc-gone">' + esc(t('gone')) + '</span>' : '') + (v ? '<span class="cv">' + v + '</span>' : '') + '</' + B.split(' ')[0] + '></li>'; };

  /* Karte ganz oben, für beide Ansichten: Event (Überschrift), Seasons und in der Allianz-Ansicht die Legionen. Einzelnes Mitglied: seine Punkte je Season */
  function renderPick() {
    const M = metricOf(S.metric);
    $('eBody').innerHTML = S.tab !== 'pl' ? seaRow(M) + legRow(M) : S.pm === 'compare' || !ROSTER.length ? seaRow(M, null, false) : seaRow(M, plOf(curPk()));
  }
  function renderDetail() {
    renderPick(); const c = viewC();
    if (!c.n) { $('dBody').innerHTML = noneMsg(c); return; }
    const prev = (v) => (v != null && c.lastN ? t('stPrev', { v: fmtC(v) }) : '');
    $('dBody').innerHTML = '<div class="sc-stats">' + tile('sum', t('stSum'), fmtC(c.sum), prev(c.lastN && !c.tot ? c.lastSum : null)) + tile('n', t(c.tot ? 'stNT' : 'stN'), String(c.n), c.L ? t('lgOf', { n: c.of }) : t('stOf', { n: ROSTER.length })) + tile('med', t('stMed'), fmtC(c.med), prev(c.lmed)) + tile('best', t('stBest'), fmtC(c.best.v), c.best.p.name) + '</div>' +
      (c.hasK ? partNote(c) : topNote(c)) + (c.tot ? '<p class="sc-note">' + esc(t('totNote')) + '</p>' : '') + mixNote(c) + runNote(c) + (D.all ? seasonBars(c) : c.days ? '<h3 class="sc-h3">' + esc(t('daysT' + (c.M.ed ? 'E' : ''))) + '</h3>' + daysHtml(c) : '');
  }

  function renderTop() {
    const c = viewC(), day = c.hasK ? -1 : daySel(c); $('tHdS').textContent = [lgT(), day >= 0 ? edLabel(c.M, day) : ''].filter(Boolean).join(' · ');   // Event und Season stehen schon oben
    $('tCard2').hidden = c.hasK;   // Events mit Königreich-Platz: „EVO im Königreich“ steht an dieser Stelle (sonst zweimal fast dieselbe Liste)
    if (!c.n || c.hasK) { $('tBody').innerHTML = ''; return; }
    let rows = c.rows;
    if (day >= 0) { rows = c.rows.filter((x) => x.d && x.d[day] > 0).map((x) => ({ p: x.p, v: x.d[day], l: null })).sort((a, b) => b.v - a.v || cmpS(a.p.name, b.p.name)); rows.forEach((x, i) => { x.r = i && rows[i - 1].v === x.v ? rows[i - 1].r : i + 1; }); }   /* ein Tag: eigene Reihenfolge, ohne Vergleich zum Zyklus davor */
    const list = S.topAll ? rows : rows.slice(0, 10), mx = rows.length ? rows[0].v : 1, hasL = rows.some((x) => x.l);
    /* Tipp auf Median: grüne Linie an der Stelle, an der dieser Wert liegt */
    const mk = S.mark && S.topAll && day < 0 ? c.med : null, at = mk == null ? -1 : rows.findIndex((x) => x.v < mk);
    const line = mk == null ? '' : '<div class="sc-mark"><span>' + esc(t('stMed') + ' ' + fmtC(mk)) + '</span></div>';
    let h = list.map((x, i) => (i === at ? line : '') + '<button type="button" class="gw-row' + (selOn(x.p.key) ? ' on' : '') + '" data-k="' + esc(x.p.key) + '"' + (S.tab === 'pl' ? ' aria-pressed="' + selOn(x.p.key) + '"' : '') + '><span class="gw-rk mono">' + (x.r <= 3 ? '<i class="pw-medal">' + MEDAL[x.r - 1] + '</i>' : x.r) + '</span>' + av(x.p, 44) +
      '<span class="gw-rn">' + nmB(x.p) + '</span><span class="gw-rv mono">' + fmtC(x.v) + '</span>' + (dl(x.v, x.l) || (hasL ? '<span class="sc-dl"></span>' : '')) +
      '<i class="gw-bar" style="width:calc((100% - var(--bl) - var(--br))*' + (x.v / mx).toFixed(4) + ')"></i></button>').join('') + (at < 0 ? line : '');
    if (rows.length > 10) h += '<button type="button" class="gw-more" id="topMore" aria-expanded="' + S.topAll + '"><span>' + esc(S.topAll ? t('topLess') : t('topAll', { n: rows.length })) + '</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>';
    $('tBody').innerHTML = (day >= 0 ? '<button type="button" class="es-pill on sc-dx" data-dx="1" aria-label="' + esc(edLabel(c.M, day) + ': ' + t('daysSum')) + '">' + ic(c.M.k) + esc(edLabel(c.M, day)) + ' <span aria-hidden="true">✕</span></button>' : '') + h;
  }

  /* EVO im Königreich: Platz der Mitglieder in der Rangliste des Königreichs (nur Events mit Königreich-Platz), je Ausgabe */
  function kcEds(c) {
    const M = c.M; let n = 1;
    if (M.kd) c.rows.forEach((x) => { if (x.kr) x.kr.forEach((r, i) => { if (r > 0 && i >= n) n = i + 1; }); });   /* Tage bis zum letzten mit Rangliste */
    if (M.ed) { n = ((D.ev && D.ev[M.k]) || []).length; if (!n) c.rows.forEach((x) => { if (x.kr && x.kr.length > n) n = x.kr.length; }); }   /* so viele Ausgaben wie Termine bekannt sind */
    const out = [];
    for (let i = 0; i < n; i++) if (c.nk && c.nk[i]) {   // Ausgabe ohne Platz im Königreich: Reihenfolge in der Allianz
      const a = c.rows.filter((x) => x.d && x.d[i] > 0).map((x) => ({ x: x, v: x.d[i] })).sort((a, b) => b.v - a.v || cmpS(a.x.p.name, b.x.p.name));
      a.forEach((y, j) => { y.r = j && a[j - 1].v === y.v ? a[j - 1].r : j + 1; }); out.push(a);
    } else out.push(c.rows.filter((x) => x.kr && x.kr[i] > 0).map((x) => ({ x: x, r: x.kr[i], v: M.kd ? (x.kv && x.kv[i]) || (x.d ? x.d[i] : x.v) || 0 : M.ed ? (x.d && x.d[i]) || 0 : x.v })).sort((a, b) => a.r - b.r || cmpS(a.x.p.name, b.x.p.name)));
    return out;
  }
  const kcLast = (eds) => { for (let i = eds.length - 1; i >= 0; i--) if (eds[i].length) return i; return eds.length - 1; };   // ohne Auswahl: die jüngste Ausgabe mit Mitgliedern
  function renderKc() {
    const c = C[S.metric], card = $('kCard'), kd = c.kd; card.hidden = !(c.hasK || kd);
    if (card.hidden) return;
    const key = dayKey(); if (S.kKey !== key) { S.kKey = key; S.kEd = -1; S.kAll = false; }
    const eds = kcEds(c); let ed = S.kEd;
    if (ed < 0 || ed >= eds.length || (kd && !eds[ed].length)) ed = kcLast(eds);   // Kingdom of Power: für Tage ohne Rangliste (z. B. S23, Tag 1 und 2) gibt es nichts zu zeigen
    const rows = eds[ed] || [], best = rows[0], unk = !!(c.nk && c.nk[ed]);
    $('kHdT').textContent = unk ? t('topT') : t('kcT', { a: D.alliance });
    let h = (c.M.ed || kd) && eds.length > 1 ? '<div class="gw-seg sc-keds" role="group" aria-label="' + esc(t(kd ? 'kcEdD' : 'kcEd')) + '">' + eds.map((r, i) => kd && !r.length ? '' : '<button type="button" class="es-pill' + (i === ed ? ' on' : '') + '" data-e="' + i + '" aria-pressed="' + (i === ed) + '">' + esc(edLabel(c.M, i)) + '</button>').join('') + '</div>' : '';
    const km = c.km && c.km[ed] > 0 ? c.km[ed] : 0;
    if (!unk) h += '<div class="sc-stats sc-kst' + (km ? ' n3' : '') + '">' + tile('kn', t(kd ? 'kcN2' : 'kcN', { a: D.alliance }), String(rows.length), t('kcNs')) + (best ? tile('kb', t('kcBest'), String(best.r), best.x.p.name) : '') +
      (km ? tile('km', t('stKMed'), fmtC(km), t('stKMedS'), ' aria-expanded="' + S.kInf + '"') : '') + '</div>';
    if (km && S.kInf) h += '<p class="sc-note sc-kmx">' + esc(t('kMedX', { n: rows.filter((y) => y.v > km).length, m: rows.length, a: D.alliance })) + '</p>';
    if (!rows.length) h += '<p class="gw-msg">' + esc(t(kd ? 'kcNone2' : 'kcNone', { a: D.alliance })) + '</p>';
    else {
      const list = S.kAll ? rows : rows.slice(0, 10), mx = Math.max.apply(null, rows.map((y) => y.v)) || 1;
      h += '<div class="sc-top">' + list.map((y) => '<button type="button" class="gw-row' + (S.hl === y.x.p.key ? ' on' : '') + '" data-k="' + esc(y.x.p.key) + '"><span class="gw-rk mono">' + (y.r <= 3 ? '<i class="pw-medal">' + MEDAL[y.r - 1] + '</i>' : y.r) + '</span>' + av(y.x.p, 44) +
        '<span class="gw-rn">' + nmB(y.x.p) + '</span><span class="gw-rv mono">' + fmtC(y.v) + '</span><i class="gw-bar" style="width:calc((100% - var(--bl) - var(--br))*' + (y.v / mx).toFixed(4) + ')"></i></button>').join('') +
        (rows.length > 10 ? '<button type="button" class="gw-more" id="kMore" aria-expanded="' + S.kAll + '"><span>' + esc(S.kAll ? t('topLess') : t('topAll', { n: rows.length })) + '</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>' : '') + '</div>';
    }
    $('kBody').innerHTML = h + '<p class="sc-note">' + esc(t(unk ? 'kcNoRk' : kd ? (!c.M.nd ? 'kcCap4' : rows.length && rows.every((y) => y.x.d && y.v === y.x.d[ed]) ? 'kcCap5' : 'kcCap3') : c.M.k === 'castle' || c.M.k === 'vikings' ? 'kcCap2' : 'kcCap', { tag: tag() })) + '</p>';
  }
  function renderChange() {
    const c = viewC(), both = c.rows.filter((x) => x.l), no = !!D.all || !c.n || !c.lastN || both.length < 2;
    $('cCard2').hidden = no; if (no) { $('cBody').innerHTML = ''; return; }   // ohne Vergleich zum Zyklus davor entfällt die Karte
    $('cHdS').textContent = lgT();
    const diff = both.map((x) => ({ x: x, d: x.v - x.l })).sort((a, b) => b.d - a.d || cmpS(a.x.p.name, b.x.p.name));
    const ups = diff.filter((y) => y.d > 0).slice(0, 5), dns = diff.filter((y) => y.d < 0).slice(-5).reverse();
    const row = (y) => '<button type="button" class="sc-ch" data-k="' + esc(y.x.p.key) + '">' + av(y.x.p, 44) + '<span class="nm">' + esc(y.x.p.name) + '</span><span class="vv mono">' + sgn(y.d) + fmtC(Math.abs(y.d)) + '<small>' + fmtC(y.x.l) + ' → ' + fmtC(y.x.v) + '</small></span>' + dl(y.x.v, y.x.l) + '</button>';
    const col = (k, a) => '<div><h3 class="sc-h3">' + esc(t(k)) + '</h3>' + (a.length ? a.map(row).join('') : '<p class="gw-msg">' + esc(t('chNoneRow')) + '</p>') + '</div>';
    $('cBody').innerHTML = '<div class="sc-two">' + col('chUp', ups) + col('chDn', dns) + '</div><p class="sc-note">' + esc(t('chNote') + (c.L ? ' ' + t('lgChNote') : '')) + '</p>';
  }

  function renderPart() {
    const c = C[S.metric], N = ROSTER.length;
    $('pHdS').textContent = N + NB + t('view');
    const row = (M) => { const k = C[M.k]; return '<button type="button" class="sc-pr" data-m="' + M.k + '" data-on="' + (M.k === S.metric ? 1 : 0) + '" aria-pressed="' + (M.k === S.metric) + '"><span class="sc-prh"><span class="sc-pn1">' + ic(M.k) + '<span>' + esc(t('m_' + M.k)) + '</span></span>' +
      (k.zero ? '<b class="z">' + esc(t('kNone')) + '</b>' : '<b class="mono"><span>' + (N === 100 ? '' : k.n) + '</span><span>' + pct0(N ? k.n / N : 0) + '</span></b>') + '</span><span class="sc-prb" aria-hidden="true"><i style="width:' + (N ? (k.n / N * 100).toFixed(1) : 0) + '%"></i></span></button>'; };
    let h = '<div class="sc-prs">' + MET.filter((M) => !isRk(M)).map(row).join('') + '</div><h3 class="sc-h3">' + esc(t('paR')) + '</h3><div class="sc-prs">' + MET.filter((M) => isRk(M)).map(row).join('') + '</div><p class="sc-cap">' + esc(t('paRs')) + '</p>';
    const non = ROSTER.filter((p) => !(p.m[S.metric] && p.m[S.metric].t > 0)).sort(byName);
    if (c.zero) { $('pBody').innerHTML = h + noneMsg(c); return; }
    const hd = esc(t(isRkC(c) ? 'paNoneT' : isRk(c.M) ? 'paNoneM' : 'paNone', { m: c.M.n })) + '<small>' + non.length + '</small>';
    /* Liste immer eingeklappt; einmal geöffnet, bleibt sie beim Wechsel des Events offen */
    h += non.length ? '<details class="sc-fold"' + (S.nonOpen ? ' open' : '') + '><summary class="sc-h3">' + hd + '</summary><ul class="sc-chips">' + non.map((p) => chip(p)).join('') + '</ul></details>'
      : '<h3 class="sc-h3">' + hd + '</h3><p class="gw-msg">' + esc(t('paAll')) + '</p>';
    $('pBody').innerHTML = h;
  }

  /* ---------- Spielerkarte ---------- */
  /* Platz im Königreich (Rangliste des ganzen Königreichs, auch gegen andere Allianzen) – getrennt vom Platz in der Allianz.
     null = für dieses Event gibt es keine Königreich-Rangliste; { na } = noch nicht erfasst; { out } = nicht in den Top 100; sonst { r, i } = bester Platz und Ausgabe */
  function kInfo(M, c, x) {
    if (!c.hasK && !c.kd) return M.top ? { na: true } : null;
    if (!x || !x.kb) return x && c.nk && x.d && x.d.some((v, i) => v > 0 && c.nk[i]) ? { na: true, ed: true } : { out: true };
    return { r: x.kb, i: x.ki };
  }
  const kShort = (M, c, x) => { const k = kInfo(M, c, x); return !k || k.na ? '' : k.out ? (M.kd ? '' : t('rkKo')) : t('rkKs', { r: k.r }); };
  function rankTiles(M, c, x) {
    const k = kInfo(M, c, x);
    const kv = !k || k.na ? '<b>–</b><small>' + esc(t(k && k.ed ? 'rkNaE' : 'rkNaS')) + '</small>'
      : k.out ? '<b>' + esc(t(M.kd ? 'rkOut2' : 'rkOut')) + '</b> <small>' + esc(t(M.kd ? 'rkOut2S' : 'rkOutS')) + '</small>'
      : '<b>' + esc(t('rkKv', { r: k.r })) + '</b> <small>' + esc((M.ed || M.kd) && x.d ? t(M.kd ? 'rkBestD' : 'rkBest', { e: edLabel(M, k.i) }) : t(M.kd ? 'rkTop2' : 'rkTop')) + '</small>';
    const al = '<button type="button" data-rk="a"><span>' + esc(t('rkA')) + '</span> <b>' + (x.r <= 3 ? '<i class="pw-medal">' + MEDAL[x.r - 1] + '</i> ' : '') + esc(t('rank', { r: x.r, n: c.n })) + '</b> <small>' + esc(t('rkAsub')) + '</small></button>';
    /* Platz in der eigenen Legion (nur wo sie bekannt ist): führt in die Allianz-Ansicht zu dieser Legion */
    if (!D.all && x.g) { const L = x.g[0] >= x.g[1] ? 1 : 2, lc = legionC(M.k, L, D.season), y = lc.map.get(x.p.key);
      return '<div class="sc-rk">' + al + '<button type="button" data-rk="l" data-lg="' + L + '"><span>' + esc(t('lgN', { n: L })) + '</span> <b>' + (y.r <= 3 ? '<i class="pw-medal">' + MEDAL[y.r - 1] + '</i> ' : '') + esc(t('rank', { r: y.r, n: lc.n })) + '</b> <small>' + esc(lgGap(c) > 0 ? t('lgInD', { d: evDays({ k: M.k, only: D.lg[M.k] }) }) : t('lgIn')) + '</small></button></div>'; }
    if (D.all || !k) return '<div class="sc-rk one">' + al + '</div>';
    const tg = k.na ? 'div' : 'button';   /* noch nicht erfasst: dorthin führt kein Tipp */
    return '<div class="sc-rk">' + al + '<' + tg + (k.na ? '' : ' type="button" data-rk="k"') + (k.r ? ' class="is-k"' : '') + '><span>' + esc(t('rkK')) + '</span> ' + kv + '</' + tg + '></div>';
  }
  /* Säule eines Tages oder einer Ausgabe in der Spieler-Ansicht: Schalter, außer die Ausgabe ist noch nicht erfasst */
  const dayOpen = (M, i) => M.ed && !(D.ev && D.ev[M.k] && D.ev[M.k][i]);
  const dayBtn = (M, i, v) => (dayOpen(M, i) ? ['<span class="pw-d">', '</span>'] : ['<button type="button" class="pw-d' + (S.pd === i ? ' on' : '') + '" data-pd="' + i + '" aria-pressed="' + (S.pd === i) + '"' + (v ? ' aria-label="' + esc(edLabel(M, i) + ', ' + v) + '"' : '') + '>', '</button>']);
  /* Zeile unter den Säulen: Wert, Platz in der Allianz und (je Ausgabe) im Königreich an diesem Tag */
  function dayLine(M, c, x, i) {
    if (dayOpen(M, i)) return '';
    const v = x.d[i], a = c.rows.map((y) => (y.d ? y.d[i] : 0)).filter((w) => w > 0), kr = x.kr && x.kr[i];
    return '<p class="sc-pdl"><b>' + esc(edLabel(M, i)) + ': ' + (v > 0 ? fmtC(v) : esc(t('kNone'))) + '</b>' + (v > 0 ? '<span>' + esc(t('rkA') + ': ' + t('rank', { r: a.filter((w) => w > v).length + 1, n: a.length })) + '</span>' : '') +
      (kr ? '<span>' + esc(t('rkK') + ': ' + t('rkKv', { r: kr })) + '</span>' : '') + (c.days[i].med ? '<span>' + esc(t('dlgMed', { v: fmtC(c.days[i].med) })) + '</span>' : '') + '</p>';
  }
  function metricBlock(p, M) {
    const c = C[M.k], x = c.map.get(p.key), m = p.m[M.k], h = '<section class="sc-pm">';
    if (!x) return h + '<p class="gw-msg">' + (p.stub ? esc(t('dlgNotIn', { n: D.season })) : c.zero ? esc(t('dlgNoYet')) : esc(t(isRkC(c) ? 'dlgNoT' : isRk(c.M) ? 'dlgNoM' : 'dlgNo')) + (m && m.l > 0 ? ' ' + esc(t('dlgWas', { v: fmtC(m.l) })) : '')) + '</p></section>';
    const pos = (v) => (c.p95 > c.p5 ? Math.max(0, Math.min(100, (v - c.p5) / (c.p95 - c.p5) * 100)) : 50);
    const q1 = pos(c.q1), q3 = pos(c.q3);
    let o = h + '<div class="gw-big"><b class="mono" title="' + fmtF(x.v) + '">' + fmtC(x.v) + '</b></div>' + rankTiles(M, c, x);
    if (x.l || !D.all) o += '<p class="gw-sub">' + (x.l ? dl(x.v, x.l) + ' <b class="mono">' + sgn(x.v - x.l) + fmtC(Math.abs(x.v - x.l)) + '</b> · ' + esc(t('vsPrev')) + ': ' + fmtC(x.l) : esc(t(!c.lastN ? 'dlgNoCmp' : isRk(M) ? 'dlgNoPrevT' : 'dlgNoPrev'))) + '</p>' + (x.l ? runNote(c) : '');
    o += '<div class="gw-rt" aria-hidden="true"><i class="gw-rb" style="left:' + q1.toFixed(1) + '%;width:' + Math.max(0, q3 - q1).toFixed(1) + '%"></i><i class="gw-rm" style="left:' + pos(c.med).toFixed(1) + '%"></i><i class="gw-rp" style="left:' + pos(x.v).toFixed(1) + '%"></i></div>';
    o += '<p class="gw-rl">' + esc(t('dlgMed', { v: fmtC(c.med) }) + ' · ' + t('dlgMid', { a: fmtC(c.q1), b: fmtC(c.q3) })) + '</p>';
    if (kmVals(c).length) o += '<p class="gw-rl sc-kml">' + esc(kmVals(c).length > 1 ? t('dlgKMedE', { v: kmText(c, true) }) : t('dlgKMed', { v: kmText(c, true) })) + '</p>';
    if (M.nd && x.d) {
      const mx = Math.max.apply(null, x.d.concat(c.days.map((d) => d.med), c.km || [])) || 1;
      o += '<h3 class="sc-h3">' + esc(t(M.ed ? 'dlgDaysE' : 'dlgDays')) + '</h3><div class="pw-days all sc-days" role="group" aria-label="' + esc(t(M.ed ? 'dlgDaysE' : 'dlgDays')) + '" style="grid-template-columns:repeat(' + M.nd + ',minmax(0,1fr))">' +
        x.d.map((v, i) => { const [B0, B1] = dayBtn(M, i, fmtC(v)); return B0 + '<span class="pw-dv">' + (v ? fmtC(v) : '–') + '</span><span class="pw-col"><i class="pw-bar" style="height:' + (v / mx * 100).toFixed(1) + '%"></i>' + (c.days[i].med ? '<i class="pw-md" style="bottom:' + (c.days[i].med / mx * 100).toFixed(1) + '%"></i>' : '') + (c.km && c.km[i] > 0 ? '<i class="pw-km" style="bottom:' + (c.km[i] / mx * 100).toFixed(1) + '%"></i>' : '') + '</span><span class="pw-dn">' + esc(edLabel(M, i)) + '</span>' + ((M.ed || M.kd) && x.kr ? '<span class="pw-dk" title="' + esc(x.kr[i] ? t('rkKs', { r: x.kr[i] }) : M.kd ? '' : t('rkOut')) + '">' + (x.kr[i] ? '#' + x.kr[i] : '') + '</span>' : '') + B1; }).join('') + '</div>' + (S.pd >= 0 && S.pd < M.nd ? dayLine(M, c, x, S.pd) : '') + '<p class="sc-leg"><span><i class="a"></i>' + esc(t('leMed')) + '</span>' + (kmVals(c).length ? '<span><i class="k"></i>' + esc(t('stKMed')) + '</span>' : '') + ((M.ed || M.kd) && x.kr ? '<span><b class="mono">#</b>' + esc(t('leRk')) + '</span>' : '') + '</p>';
    }
    return o + '</section>';
  }
