  /* ---------- Hall of Fame: alle Seasons zusammen ----------
     Medaillen = Plätze 1 bis 3 in der Allianz, je Event und Season. Darunter je Event die Top 10 (Summe aller Seasons).
     Hängt nicht an der gewählten Season; ein Tipp öffnet das Mitglied mit allen Seasons. */
  /* Ist das Event in dieser Season vorbei? Ältere Seasons immer. In der jüngsten: nach seinem letzten Tag (span), wenn alle Ausgaben da sind (eds, fin), sonst sobald es Punkte gibt */
  function hofDone(s, M) {
    if (s !== ALL.SE[ALL.SE.length - 1]) return true;
    const a = SEA_ANCHOR.ms + (s.n - SEA_ANCHOR.n) * SEA_LEN, need = M.eds || M.fin;
    if (!Number.isFinite(s.stamp) || s.stamp >= a + SEA_LEN) return true;
    if (M.span) return s.stamp >= a + (M.span[1] + 1) * 864e5;
    return !need || ((s.ev && s.ev[M.k]) || []).length >= need;
  }
  const ranked = (a, same) => { a.forEach((x, i) => { x.r = i && same(a[i - 1], x) ? a[i - 1].r : i + 1; }); return a; };
  function hofData() {
    const who = new Map(mergeAll(ALL.SE).map((p) => [p.key, p])), med = new Map(), ev = [];
    MET.forEach((M) => {
      const sm = new Map();
      ALL.SE.forEach((s) => { const c = CS[s.n].C[M.k], done = hofDone(s, M);
        c.rows.forEach((x) => { const k = x.p.key; sm.set(k, (sm.get(k) || 0) + x.v);
          if (done && x.r <= 3) { const o = med.get(k) || { p: who.get(k), m: [0, 0, 0] }; o.m[x.r - 1]++; med.set(k, o); } }); });
      if (!sm.size) return;
      const rows = ranked(Array.from(sm).map(([k, v]) => ({ p: who.get(k), v: v })).sort((a, b) => b.v - a.v || cmpS(a.p.name, b.p.name)), (a, b) => a.v === b.v);
      ev.push({ M: M, rows: rows });
    });
    const md = ranked(Array.from(med.values()).sort((a, b) => b.m[0] - a.m[0] || b.m[1] - a.m[1] || b.m[2] - a.m[2] || cmpS(a.p.name, b.p.name)), (a, b) => a.m.join() === b.m.join());
    return { med: md, ev: ev };
  }
  const hofRk = (r) => '<span class="gw-rk mono">' + (r <= 3 ? '<i class="pw-medal">' + MEDAL[r - 1] + '</i>' : r) + '</span>';
  function renderHof() {
    const on = S.tab === 'hof'; $('hof').hidden = !on; if (!on) return;
    const H = hofData(), SE = ALL.SE, one = SE.length < 2, sp = one ? 'S' + SE[0].n : 'S' + SE[0].n + '–S' + SE[SE.length - 1].n;
    $('hmT').textContent = t('hofM'); $('hmS').textContent = sp; $('heT').textContent = t('hofE'); $('heS').textContent = sp;
    const list = S.hAll ? H.med : H.med.slice(0, 10);
    $('hmB').innerHTML = !H.med.length ? '<p class="gw-msg">' + esc(t('hofNo')) + '</p>' :
      '<div class="sc-mh" aria-hidden="true"><span></span>' + MEDAL.map((m) => '<i class="pw-medal">' + m + '</i>').join('') + '</div>' +
      list.map((x) => '<button type="button" class="gw-row sc-mr" data-k="' + esc(x.p.key) + '" aria-label="' + esc(t('rkS', { r: x.r }) + ', ' + x.p.name + (x.p.gone ? ' (' + t('gone') + ')' : '') + ': ' + t('hofAr', { g: x.m[0], s: x.m[1], b: x.m[2] })) + '"><span class="gw-rk mono">' + x.r + '</span>' + av(x.p, 44) + '<span class="gw-rn">' + nmB(x.p) + '</span>' +
        x.m.map((v) => '<span class="mc mono' + (v ? '' : ' z') + '">' + (v || '–') + '</span>').join('') + '</button>').join('') +
      (H.med.length > 10 ? '<button type="button" class="gw-more" id="hmMore" aria-expanded="' + S.hAll + '"><span>' + esc(S.hAll ? t('topLess') : t('topAll', { n: H.med.length })) + '</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>' : '') +
      '<p class="sc-note">' + esc(t('hofMn')) + '</p>';
    $('heB').innerHTML = (one ? '' : '<p class="sc-cap">' + esc(t('hofSumS')) + '</p>') +
      H.ev.map((e) => { const a = e.rows, mx = a[0].v, k = e.M.k;
        return '<details class="sc-hev" data-ev="' + k + '"' + (S.hOpen[k] ? ' open' : '') + '><summary>' + ic(k) + '<span class="hn"><b>' + esc(t('m_' + k)) + '</b><small>' + MEDAL[0] + ' ' + esc(a[0].p.name) + '</small></span><span class="hv mono">' + fmtC(mx) + '</span></summary><div class="sc-hl">' +
          a.slice(0, 10).map((x) => '<button type="button" class="gw-row" data-k="' + esc(x.p.key) + '" data-m="' + k + '">' + hofRk(x.r) + av(x.p, 44) + '<span class="gw-rn">' + nmB(x.p) + '</span>' + '<span class="gw-rv mono">' + fmtC(x.v) + '</span><i class="gw-bar" style="width:calc((100% - var(--bl) - var(--br))*' + (x.v / mx).toFixed(4) + ')"></i></button>').join('') + '</div></details>'; }).join('');
  }
  /* aus der Hall of Fame zum Mitglied: Event der angetippten Zeile, alle Seasons */
  function hofGo(b) {
    if (b.dataset.m) S.metric = S.sort = b.dataset.m;
    S.sea = S.want = ALL.SE.length > 1 ? ALLSEA : ALL.SE[0].n; S.lg = 0; S.pm = 'single'; resetSel(); S.pk = b.dataset.k; S.tab = 'pl';
    selectSeason(); calc(); renderAll(); goTop();
  }
  function bindHof() {
    $('hof').addEventListener('click', (ev) => {
      if (ev.target.closest('#hmMore')) { S.hAll = !S.hAll; renderHof(); $('hmMore').focus({ preventScroll: true }); return; }
      const b = ev.target.closest('.gw-row'); if (b) hofGo(b);
    });
    $('heB').addEventListener('toggle', (ev) => { const k = ev.target.dataset && ev.target.dataset.ev; if (k) S.hOpen[k] = ev.target.open; }, true);
  }
