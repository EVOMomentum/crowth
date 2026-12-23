  /* ---------- Auswahlleiste: Event-Menü (mit Icons), Spieler Einzeln/Vergleich ---------- */
  const CMPC = ['#2b4c6f', '#c9a24b', '#2f8f83', '#9c4f8a', '#c4573a'];
  const byKey = (k) => ROSTER.find((p) => p.key === k);
  function curPk() {
    if (S.pk && byKey(S.pk)) return S.pk;
    const c = C[S.metric]; return c && c.n ? c.rows[0].p.key : (ROSTER[0] ? ROSTER[0].key : '');
  }
  const selOn = (k) => S.tab === 'pl' && (S.pm === 'compare' ? S.cmp.indexOf(k) >= 0 : k === curPk());
  const metricOf = (k) => MET.find((M) => M.k === k) || MET[0];
  const chevron = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>';

  function renderEv() {
    if (!C) return;
    const k = S.metric;
    $('evI').innerHTML = ic(k); $('evV').textContent = t('m_' + k);
    $('evMenu').innerHTML = MET.map((M) => { const c = C[M.k];
      return '<li role="option" tabindex="-1" data-m="' + M.k + '" aria-selected="' + (M.k === k) + '">' + ic(M.k) + '<span class="en">' + esc(t('m_' + M.k)) + '</span><span class="ev mono">' + (c.n ? fmtC(c.sum) : '–') + '</span></li>'; }).join('');
  }
  function renderPl() {
    keepFocus($('plSeg'), () => { $('plSeg').innerHTML = [['single', 'plOne'], ['compare', 'plCmp']].map((a) =>
      '<button type="button" class="es-pill' + (S.pm === a[0] ? ' on' : '') + '" data-p="' + a[0] + '" aria-pressed="' + (S.pm === a[0]) + '">' + esc(t(a[1])) + '</button>').join(''); });
  }
  /* Hauptansicht: Allianz | Spieler */
  const VT = [['all', 'tabAll', '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>'], ['pl', 'tabPl', '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>']];
  /* Tastatur: Wird eine Schaltergruppe neu aufgebaut, bleibt der Fokus auf dem gleichen Schalter (sonst springt er an den Seitenanfang) */
  function keepFocus(el, fn) {
    const a = document.activeElement, at = a && el.contains(a) ? Array.from(a.attributes).find((x) => /^data-/.test(x.name)) : null;
    fn();
    if (at) { const b = Array.from(el.querySelectorAll('button')).find((x) => x.getAttribute(at.name) === at.value); if (b) b.focus({ preventScroll: true }); }
  }
  /* Allianz-Ansicht, ab 900 px: Karten auf zwei Spalten verteilen. Reihenfolge Top 10 oder Königreich (nur eine von beiden ist sichtbar), Veränderung, Teilnahme, Seasons; jede Karte kommt in die
     jeweils kürzere Spalte. Gemessen wird einmal beim Aufbau; wer eine Liste aufklappt, verschiebt danach nichts mehr. */
  const COLQ = window.matchMedia ? window.matchMedia('(min-width:900px)') : null;
  function balanceCols() {
    const L = $('colL'), R = $('colR'); if (!L || !R) return;
    const cs = ['tCard2', 'kCard', 'cCard2', 'pCard2', 'hCard'].map($).filter(Boolean);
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
  /* Goldene Pille unter dem gewählten Schalter: sitzt hinter den Schaltern und gleitet beim Wechsel zum neuen Platz (translate/width per CSS-Übergang),
     dabei läuft kurz die Dehnen-und-Stauchen-Animation (scale). instant = ohne Übergang (erste Platzierung, Fenstergröße, Schrift geladen). */
  function glideSync(host, onSel, instant) {
    if (!host) return;
    let g = host.querySelector(':scope > .glide');
    if (!g) { g = document.createElement('span'); g.className = 'glide'; g.setAttribute('aria-hidden', 'true'); host.insertBefore(g, host.firstChild); host.classList.add('has-glide'); }
    const on = host.querySelector(onSel);
    if (!on || !on.offsetWidth) { g.style.opacity = '0'; delete g.dataset.x; return; }
    const hb = host.getBoundingClientRect(), b = on.getBoundingClientRect(), x = b.left - hb.left - host.clientLeft, y = b.top - hb.top - host.clientTop;
    const first = g.dataset.x == null, moved = !first && (Math.abs(+g.dataset.x - x) > 0.5 || Math.abs(+g.dataset.w - b.width) > 0.5);
    if (first || instant) g.classList.add('nt');
    g.style.opacity = '1'; g.style.borderRadius = getComputedStyle(on).borderRadius;
    g.style.setProperty('--gx', x.toFixed(2) + 'px'); g.style.setProperty('--gy', y.toFixed(2) + 'px'); g.style.setProperty('--gw', b.width.toFixed(2) + 'px'); g.style.setProperty('--gh', b.height.toFixed(2) + 'px');
    if (first || instant) { void g.offsetWidth; g.classList.remove('nt'); }
    else if (moved) { g.classList.remove('go'); void g.offsetWidth; g.classList.add('go'); }
    g.dataset.x = x; g.dataset.w = b.width;
  }
  const glideAll = (instant) => { glideSync($('vt'), '.vt-b.on', instant); glideSync($('langG'), 'button[aria-pressed=true]', instant); };
  function renderTab() {
    const vt = $('vt'); vt.setAttribute('aria-label', t('tabAria'));
    const have = vt.querySelectorAll('.vt-b');
    if (have.length === VT.length) have.forEach((b, i) => { const on = S.tab === VT[i][0]; b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); b.querySelector('span').textContent = t(VT[i][1]); });   // vorhandene Schalter nur umschalten: der Fokus bleibt, die Pille gleitet
    else keepFocus(vt, () => { vt.innerHTML = VT.map((a) => '<button type="button" class="vt-b' + (S.tab === a[0] ? ' on' : '') + '" data-t="' + a[0] + '" aria-pressed="' + (S.tab === a[0]) + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + a[2] + '</svg><span>' + esc(t(a[1])) + '</span></button>').join(''); });
    glideSync(vt, '.vt-b.on');
    $('ctlPl').hidden = S.tab !== 'pl';
    const g = document.querySelector('.sc-grid'); if (g) g.setAttribute('data-tab', S.tab);
  }
  function setTab(v) {
    if (v !== 'all' && v !== 'pl') return;
    const was = S.tab; S.tab = v;
    renderTab(); renderPlayer(); renderTop(); balanceCols();
    if (v !== was) { const el = $('vt'); if (el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start', behavior: 'auto' }); }
  }
  function evOpen(open, focus) {
    const m = $('evMenu'); m.hidden = !open; $('evBtn').setAttribute('aria-expanded', String(open));
    if (open) {
      m.style.left = '-1px'; m.style.maxWidth = '';
      const vw = document.documentElement.clientWidth, r = m.getBoundingClientRect();
      if (r.right > vw - 12) m.style.left = Math.min(-1, -1 - (r.right - (vw - 12))) + 'px';
      const r2 = m.getBoundingClientRect(); if (r2.left < 12) { m.style.maxWidth = Math.max(180, vw - 24) + 'px'; m.style.left = (12 - $('evBtn').parentElement.getBoundingClientRect().left) + 'px'; }
      const o = m.querySelector('[aria-selected=true]') || m.firstElementChild; if (o) o.focus();
    }
    else if (focus) $('evBtn').focus();
  }
  function setMode(v) {
    if (v === S.pm) return;
    S.pm = v;
    if (v === 'compare' && S.cmp.filter(byKey).length < 2) { const a = curPk(), o = C[S.metric].rows.map((x) => x.p.key).filter((k) => k !== a)[0]; S.cmp = [a, o].filter(Boolean); }
    renderPl(); renderPlayer(); renderTop();
  }

  /* ---------- Spieler: Einzelkarte und Vergleich ---------- */
  function singleHtml() {
    const p = byKey(curPk()), M = metricOf(S.metric);
    const ent = '<button type="button" class="gw-ent" id="sChg" aria-haspopup="dialog">' + av(p, 72, 'xl') + '<span class="sc-who"><span class="gw-nm"><b>' + esc(p.name) + '</b>' + goneB(p) + '</span><span class="sc-chg">' + esc(t('sChange')) + chevron + '</span></span></button>';
    const evs = '<h3 class="sc-h3">' + esc(t('sEvents')) + '</h3><div class="sc-pev" role="group" aria-label="' + esc(t('sEvents')) + '">' + MET.map((m) => { const c = C[m.k], x = c.map.get(p.key);
      return '<button type="button" class="sc-pe' + (m.k === S.metric ? ' on' : '') + '" data-m="' + m.k + '" aria-pressed="' + (m.k === S.metric) + '">' + ic(m.k) + '<span class="n">' + esc(t('m_' + m.k)) + '</span><span class="v mono">' + (x ? fmtC(x.v) : '–') + '</span><small>' + (x ? esc(t('rkAs', { r: x.r })) + (kShort(m, c, x) ? ' · ' + esc(kShort(m, c, x)) : '') : NB) + '</small></button>'; }).join('') + '</div>';
    return '<div class="phero">' + ent + '</div>' + metricBlock(p, M) + evs;
  }
  function compareHtml() {
    S.cmp = S.cmp.filter(byKey);
    const keys = S.cmp, M = metricOf(S.metric), c = C[M.k];
    const chips = keys.map((k, i) => { const p = byKey(k);
      return '<span class="sc-cc"><i class="cmp-dot" style="background:' + CMPC[i] + '"></i>' + av(p, 24) + '<b>' + esc(p.name) + '</b>' + goneB(p) + '<button type="button" class="sc-cx" data-k="' + esc(k) + '" aria-label="' + esc(t('cmpRm', { n: p.name })) + '">✕</button></span>'; }).join('');
    const add = keys.length < 5 ? '<button type="button" class="sc-add" id="cAdd">+ ' + esc(t('cmpAdd')) + '</button>' : '';
    let h = '<div class="sc-cchips">' + chips + add + '</div>';
    if (keys.length < 2) return h + '<p class="gw-msg">' + esc(t('cmpHint')) + '</p>';
    const ps = keys.map((k, i) => ({ p: byKey(k), x: c.map.get(k), col: CMPC[i] }));
    const mx = Math.max.apply(null, [1].concat(ps.map((o) => (o.x ? o.x.v : 0))));
    h += '<h3 class="sc-h3 sc-evh">' + ic(M.k) + '<span>' + esc(t('m_' + M.k)) + '</span></h3><div class="sc-cr">' + ps.map((o) =>
      '<div class="sc-crow"><i class="cmp-dot" style="background:' + o.col + '"></i><span class="who">' + av(o.p, 24) + '<b>' + esc(o.p.name) + '</b>' + goneB(o.p) + '</span><span class="v mono">' + (o.x ? fmtC(o.x.v) : '–') + '</span>' +
      '<span class="r">' + (o.x ? (o.x.r <= 3 ? '<i class="pw-medal">' + MEDAL[o.x.r - 1] + '</i> ' : '') + esc(t('rkA') + ': ' + t('rank', { r: o.x.r, n: c.n })) + (kShort(M, c, o.x) ? ' · <b class="sc-kb">' + esc(t('rkK') + ': ' + (kInfo(M, c, o.x).out ? t('rkOut') : t('rkKv', { r: kInfo(M, c, o.x).r }))) + '</b>' : '') + (o.x.l ? ' · ' + dl(o.x.v, o.x.l) : '') : esc(t(c.zero ? 'dlgNoYet' : (isRk(M) ? 'dlgNoT' : 'dlgNo')))) + '</span>' +
      '<span class="b" aria-hidden="true"><i style="width:' + (o.x ? Math.max(1.5, o.x.v / mx * 100).toFixed(1) : 0) + '%;background:' + o.col + '"></i></span></div>').join('') + '</div>';
    if (M.nd && ps.some((o) => o.x && o.x.d)) {
      const dm = Math.max.apply(null, [1].concat(ps.map((o) => (o.x && o.x.d ? Math.max.apply(null, o.x.d) : 0))));
      h += '<h4 class="sc-h3">' + esc(t(M.ed ? 'dlgDaysE' : 'dlgDays')) + '</h4><div class="sc-cd" style="grid-template-columns:repeat(' + M.nd + ',minmax(0,1fr))" role="img" aria-label="' + esc(t(M.ed ? 'dlgDaysE' : 'dlgDays') + ': ' + ps.map((o) => o.p.name + ' ' + (o.x && o.x.d ? o.x.d.map((v, i) => edLabel(M, i) + ' ' + fmtC(v)).join(', ') : '–')).join('; ')) + '">' +
        Array.from({ length: M.nd }, (_, i) => '<span class="g"><span class="bs">' + ps.map((o) => { const v = o.x && o.x.d ? o.x.d[i] : 0; return '<i style="height:' + (v > 0 ? Math.max(2, v / dm * 100).toFixed(1) : 0) + '%;background:' + o.col + '" title="' + esc(o.p.name + ': ' + (v ? fmtC(v) : '–')) + '"></i>'; }).join('') + '</span><span class="pw-dn">' + esc(edLabel(M, i)) + '</span></span>').join('') + '</div>';
    }
    h += '<h4 class="sc-h3">' + esc(t('sEvents')) + '</h4><div class="sc-tw"><table class="sc-t sc-ct"><thead><tr><th scope="col">' + esc(t('cmpEvT')) + '</th>' +
      ps.map((o) => '<th scope="col"><span class="dn"><i class="cmp-dot" style="background:' + o.col + '"></i>' + esc(o.p.name) + goneB(o.p) + '</span></th>').join('') + '</tr></thead><tbody>' +
      MET.map((m) => { const cc = C[m.k], vs = ps.map((o) => cc.map.get(o.p.key)), best = Math.max.apply(null, vs.map((x) => (x ? x.v : -1))), many = vs.filter(Boolean).length > 1;
        return '<tr' + (m.k === S.metric ? ' class="cur"' : '') + '><td><span class="lb">' + ic(m.k) + '<span>' + esc(t('m_' + m.k)) + '</span></span></td>' +
          vs.map((x) => (x ? '<td class="mono' + (many && x.v === best ? ' best' : '') + '">' + fmtC(x.v) + '<small>' + esc(t('rkAs', { r: x.r })) + '</small>' + (kShort(m, cc, x) ? '<small class="sc-kb">' + esc(kShort(m, cc, x)) + '</small>' : '') + '</td>' : '<td class="na">–</td>')).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
    return h;
  }
  function renderPlayer() {
    if (!D || !C) return;
    const cmp = S.pm === 'compare';
    $('sHdT').textContent = t(cmp ? 'cmpT' : 'sPlayer'); $('sHdS').textContent = t('m_' + S.metric) + (D.all ? ' · ' + t('seaAll') : D.season ? ' · ' + t('sea', { n: D.season }) + (evDays(metricOf(S.metric)) ? ' · ' + evDays(metricOf(S.metric)) : '') : '');
    $('sBody').innerHTML = (cmp && S.full && S.tab === 'pl' ? '<p class="sc-note" role="status">' + esc(t('cmpMax')) + '</p>' : '') + (!ROSTER.length ? '<p class="gw-msg">' + esc(t('tbNone')) + '</p>' : cmp ? compareHtml() : singleHtml());
    S.full = false;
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
  function hideDlg(dlg) { if (dlg.close) dlg.close(); else dlg.removeAttribute('open'); }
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
  function openPicker() {
    GM = S.pm;
    $('gdT').textContent = t('pkT', { tag: tag() }); $('gdX').setAttribute('aria-label', t('dlgClose')); $('gdQ').value = ''; $('gdQ').setAttribute('placeholder', t('tbQ')); $('gdQ').setAttribute('aria-label', t('tbQ'));
    $('gdD').textContent = t('pkDone'); $('gdF').hidden = GM !== 'compare';
    renderPicker(); showDlg($('gDlg')); $('gdB').scrollTop = 0;
  }

  function bindBar() {
    $('evBtn').addEventListener('click', () => evOpen($('evMenu').hidden, false));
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
    document.addEventListener('click', (ev) => { if (!$('evMenu').hidden && !ev.target.closest('.ev-ps')) evOpen(false, false); });
    $('vt').addEventListener('click', (ev) => { const b = ev.target.closest('button[data-t]'); if (b) setTab(b.dataset.t); });
    $('plSeg').addEventListener('click', (ev) => { const b = ev.target.closest('button[data-p]'); if (b) setMode(b.dataset.p); });
    $('sBody').addEventListener('click', (ev) => {
      if (ev.target.closest('#sChg') || ev.target.closest('#cAdd')) { openPicker(); return; }
      const x = ev.target.closest('.sc-cx'); if (x) { toggleCmp(x.dataset.k); return; }
      const e = ev.target.closest('.sc-pe'); if (e && e.dataset.m !== S.metric) setMetric(e.dataset.m);
    });
    $('gdQ').addEventListener('input', renderPicker);
    $('gdB').addEventListener('click', (ev) => {
      const b = ev.target.closest('.gw-row[data-k]'); if (!b || b.disabled) return;
      if (GM === 'compare') { toggleCmp(b.dataset.k); renderPicker(); } else { S.pk = b.dataset.k; hideDlg($('gDlg')); renderPlayer(); renderTop(); const sc = $('sChg'); if (sc) sc.focus({ preventScroll: true }); }
    });
    $('gdX').addEventListener('click', () => hideDlg($('gDlg'))); $('gdD').addEventListener('click', () => hideDlg($('gDlg')));
    $('gDlg').addEventListener('click', (ev) => { if (ev.target === $('gDlg')) hideDlg($('gDlg')); });
  }

