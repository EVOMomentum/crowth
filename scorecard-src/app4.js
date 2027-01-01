
  /* ---------- Status, Hinweise, Laden ---------- */
  function renderStatus() {
    const pill = $('pill'), pt = $('pillT'), nt = $('notice');
    const stamp = ALL ? ALL.stamp : NaN, stand = Number.isFinite(stamp) ? fmtStamp(stamp) : t('noData');
    pill.hidden = S.mode !== 'preview';
    pill.className = 'pill ' + (S.mode === 'live' ? 'live' : S.mode === 'preview' ? 'prev' : S.mode === 'loading' ? 'loading' : 'off');
    const a = Number.isFinite(stamp) ? t('standAgo', { d: stand, a: ago(Date.now() - stamp) }) : stand;
    pt.textContent = S.mode === 'loading' ? t('loading') : S.mode === 'preview' ? t('preview') + ' · ' + stand : (S.mode === 'live' ? t('live') : S.mode === 'embedded' ? t('embedded') : t('offline')) + ' · ' + a;
    nt.hidden = S.mode !== 'offline';
    if (S.mode === 'offline') { $('noticeT').textContent = t('offNotice', { d: stand }); $('noticeR').textContent = [t('offReason'), S.errE ? errText(S.errE) : S.errT, S.lastTry ? t('lastTry', { t: new Date(S.lastTry).toISOString().slice(11, 16) }) : ''].filter(Boolean).join(' '); }
    const al = D && (D.all || S.tab === 'hof'), f = D ? t(al ? 'footAll' : 'foot', { tag: tag(), s: D.season || '–' }) : '';
    $('fText').textContent = f; $('fStamp').textContent = D && Number.isFinite(D.stamp) ? t('footStamp', { d: fmtStamp(D.stamp) }) + (C && CS && interim() ? ' · ' + t('interim') : '') : '';
    document.title = t('title') + (D ? ' · ' + D.alliance + (al ? ' · ' + t('seaAll') : D.season ? ' · Season ' + D.season : '') : '');
  }
  function renderAdmin() {
    const w = (D ? D.W : []).concat(CFG_W, S.warn || []);
    $('aSrc').textContent = S.mode === 'live' ? DATA_URL : S.mode === 'preview' ? 'Vorschau aus der CSV (nicht veröffentlicht)' : 'In der Seite eingebettete Daten' + (DATA_URL ? ' (' + DATA_URL + ' nicht erreichbar)' : '');
    $('aMode').textContent = { live: 'Live', offline: 'Offline-Modus', preview: 'Vorschau', embedded: 'Nur eingebettete Daten', loading: 'Lädt' }[S.mode] || S.mode;
    $('aErr').textContent = S.err || '–';
    $('aWarn').innerHTML = w.length ? w.map((x) => '<li>' + esc(x) + '</li>').join('') : '<li>Keine</li>';
    $('aCount').textContent = w.length ? '(' + w.length + ')' : '';
  }
  function renderAll() {
    MET.forEach((M) => { M.n = t('m_' + M.k); });   // Namen der Disziplinen in der gewählten Sprache (Überschriften, Hinweise)
    renderStatic();
    if (!D) return;
    $('boot').hidden = true; $('fatal').hidden = true; $('content').hidden = false;
    renderBar(); renderDetail(); renderPlayer(); renderTop(); renderChange(); renderPart(); renderKc(); renderHof(); renderStatus(); renderAdmin(); balanceCols(); glideIn();
  }
  function fatal(msg) { $('boot').hidden = true; $('content').hidden = true; const f = $('fatal'); f.hidden = false; f.textContent = msg; }
  function show(all, mode) { ALL = all; S.data = all; S.mode = mode; fillFromNext(ALL.SE); markGone(ALL.SE); selectSeason(); calc();
    /* die Vorschau im Admin-Bereich zeigt die eingelesene Season: hat das Event dort keine Punkte, ein anderes nehmen; sonst die passende Season zum Event */
    if (mode === 'preview') { if (!C[S.metric].n) { const M = MET.find((x) => C[x.k].n); if (M) S.metric = M.k; } } else if (!C[S.metric].n) { S.sea = seaFor(S.metric); selectSeason(); calc(); }
    try { renderAll(); } catch (e) { fatal(t('fatalBoot')); if (window.console) console.error(e); } }

  const tryNorm = (raw) => { try { return normalize(raw); } catch (e) { return null; } };
  async function fetchLive() {
    const ctl = typeof AbortController === 'function' ? new AbortController() : null, to = setTimeout(() => { if (ctl) ctl.abort(); }, FETCH_TIMEOUT_MS);
    try {
      const res = await fetch(DATA_URL + (DATA_URL.indexOf('?') >= 0 ? '&' : '?') + '_=' + Date.now(), { cache: 'no-store', signal: ctl ? ctl.signal : undefined });
      if (!res.ok) { const e = new Error('HTTP'); e.http = res.status; throw e; }
      const txt = await res.text(); let raw; try { raw = JSON.parse(txt); } catch (e) { const x = new Error('JSON'); x.bad = true; throw x; }
      return normalize(raw);
    } finally { clearTimeout(to); }
  }
  const errText = (e) => (e && e.name === 'AbortError' ? t('eTimeout', { s: Math.round(FETCH_TIMEOUT_MS / 1000) }) : e && e.http ? t('eHttp', { m: 'HTTP ' + e.http }) + (e.http === 404 ? t('e404') : '') : e && (e.bad || /Datei|Spieler/.test(e.message || '')) ? t('eData') : location.protocol === 'file:' ? t('eFile', { u: DATA_URL }) : t('eNet'));
  let loading = false;
  async function load(manual) {
    if (loading || S.mode === 'preview') return; loading = true;
    if (!ALL) { S.mode = 'loading'; renderStatus(); }
    try {
      const d = await fetchLive(); S.err = ''; S.errT = ''; S.errE = null;
      const same = ALL && S.mode === 'live' && serialize(ALL) === serialize(d);
      if (!same) show(d, 'live'); else renderStatus();
    } catch (e) {
      S.err = errText(e) + (e && e.message && !e.http ? ' (' + e.message + ')' : ''); S.errT = errText(e); S.errE = e; S.lastTry = Date.now();
      if (!ALL) { const fb = SC_CFG.fbOk && SC_CFG.fb ? tryNorm(SC_CFG.fb) : null; if (fb) show(fb, DATA_URL ? 'offline' : 'embedded'); else { S.mode = 'offline'; renderStatus(); fatal(t('fatal')); } }
      else if (S.mode === 'live') show(ALL, 'offline'); else renderAll();
    } finally { loading = false; }
  }

  /* ---------- Admin: CSV einlesen ---------- */
  function parseCSV(text) {
    text = text.replace(/^﻿/, '');
    const nl = text.indexOf('\n'), first = nl >= 0 ? text.slice(0, nl) : text;
    const count = (c) => first.split(c).length - 1;
    const delim = [',', ';', '\t'].sort((a, b) => count(b) - count(a))[0];
    const rows = []; let row = [], f = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += c; }
      else if (c === '"' && !f.trim()) { q = true; f = ''; }
      else if (c === delim) { row.push(f); f = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(f); rows.push(row); row = []; f = ''; }
      else f += c;
    }
    if (f !== '' || row.length) { row.push(f); rows.push(row); }
    return rows.filter((r) => r.some((c) => c.trim() !== ''));
  }
  const leftOf = (v) => { const f = fold(v); if (!f) return null; if (/^(no|nein|false|0|n|left|ausgetreten|raus|weg)$/.test(f)) return true; if (/^(yes|ja|true|1|y|j|x|inalliance|inallianz|inderallianz|member|mitglied|active|aktiv)$/.test(f)) return false; return null; };
  const numOf = (c) => { const s = String(c).replace(/[\s ,']/g, ''); return /^\d+(\.0+)?$/.test(s) ? Math.round(parseFloat(s)) : null; };
  const nameList = (a) => a.slice(0, 10).map((n) => '„' + n + '“').join(', ') + (a.length > 10 ? ' und ' + (a.length - 10) + ' weitere' : '');
  /* Scorecard-Export in deutscher Sprache (und abweichende englische Köpfe): Spaltenköpfe (nach fold) -> Köpfe, die der Import kennt */
  const DE_COLS = (function () {
    const o = { spielername: 'name', zugehoerigkeit: 'status', vorbereitungstatus: 'preparationstate', gemengegesamt: 'brawltotal', gemengegesamtletzterzyklus: 'brawltotallastcycle',
      allianzmobilisierung: 'alliancemobilization', allianzmobilisierungletzterzyklus: 'alliancemobilizationlastcycle', staerkstergouverneur: 'strongestgovernor', staerkstergouverneurletzterzyklus: 'strongestgovernorlastcycle',
      baerenjagdschaden: 'bearhuntdamage', baerenjagdschadenletzterzyklus: 'bearhuntdamagelastcycle',
      dreiallianzwettkampfverdienst: 'triallianceclashmerit', dreiallianzwettkampfverdienstletzterzyklus: 'triallianceclashmeritlastcycle',
      schwertlandshowdownpunkte: 'swordlandshowdownpoints', schwertlandshowdownpunkteletzterzyklus: 'swordlandshowdownpointslastcycle',
      wochenbeitrag: 'weeklycontribution', wochenbeitragletzterzyklus: 'weeklycontributionlastcycle', woechentlicherbeitrag: 'weeklycontribution', woechentlicherbeitragletzterzyklus: 'weeklycontributionlastcycle',
      vorbereitunggesamt: 'preparationtotal', vorbereitunggesamtletzterzyklus: 'preparationtotallastcycle', kampf: 'battle', kampfletzterzyklus: 'battlelastcycle',
      burgkampfpunkte: 'castlebattlepoints', burgkampfplatzindentop100deskoenigreichs: 'castlebattleplaceinthekingdomstop100', burgschlachtpunkte: 'castlebattlepoints', burgschlachtplatzindentop100deskoenigreichs: 'castlebattleplaceinthekingdomstop100',
      schlachtumdasschlosspunkte: 'castlebattlepoints', schlachtumdasschlossplatzindentop100deskoenigreichs: 'castlebattleplaceinthekingdomstop100',   /* deutscher Export: „Schlacht um das Schloss 2026-12-19: Punkte“ */
      swordlandshowdownscore: 'swordlandshowdownpoints', swordlandshowdownscorelastcycle: 'swordlandshowdownpointslastcycle',   /* englischer Export: „score“ statt „points“ */
      allianzmeisterschaftsiege: 'alliancechampionshipwins', allianzmeisterschaftsiegeletzterzyklus: 'alliancechampionshipwinslastcycle' };
    for (let i = 1; i <= 6; i++) o['gemengetag' + i] = 'brawlday' + i;
    for (let i = 1; i <= 5; i++) o['vorbereitungtag' + i] = 'preparationday' + i;
    return o;
  })();
  function csvToData(text, season, stamp) {
    let rows; try { rows = parseCSV(text); } catch (e) { rows = []; }
    if (rows.length < 2) throw new Error('In der Datei stehen keine Zeilen. Bitte den Scorecard-Export als CSV nehmen.');
    const H = rows[0].map((h) => { const f = fold(h); return DE_COLS[f] || f; }), at = (h) => H.indexOf(h);   // deutsche Spaltenköpfe (Export in deutscher Sprache) auf die englischen abbilden
    const iN = at('name') >= 0 ? at('name') : H.findIndex((h) => ['spieler', 'player', 'playername', 'nickname', 'nick', 'mitglied', 'member', 'governor'].indexOf(h) >= 0);
    const iS = at('status'), iP = at('preparationstate');
    if (iN < 0) throw new Error('Die Spalte „Name“ fehlt. Bitte den Scorecard-Export als CSV nehmen.');
    const warn = [], cols = {};
    /* Spalten mit Datum im Kopf (Castle Battle): je Ausgabe Punkte und Platz. Ohne Datum im Kopf zählt der Tag des Datenstands. */
    const isoDay = (ms) => new Date(ms).toISOString().slice(0, 10);
    const datedCols = (M) => {
      const by = new Map();
      rows[0].forEach((h, i) => {
        const dm = /(\d{4}-\d{2}-\d{2})/.exec(h), f0 = fold(dm ? String(h).replace(dm[0], '') : h), f = DE_COLS[f0] || f0;
        const kind = f === M.dated + 'points' ? 'p' : f === M.dated + 'placeinthekingdomstop100' ? 'k' : ''; if (!kind) return;
        const date = dm ? dm[1] : isoDay(stamp), o = by.get(date) || { date: date, p: -1, k: -1 }; o[kind] = i; by.set(date, o);
      });
      return Array.from(by.values()).sort((x, y) => cmpS(x.date, y.date));
    };
    MET_CSV.forEach((M) => {
      if (M.dated) {
        const all = datedCols(M);
        if (!all.length) { cols[M.k] = { dated: [] }; warn.push(M.n + ': keine Spalten gefunden, die Disziplin bleibt leer.'); return; }
        let act = all.filter((c) => c.p >= 0 && rows.slice(1).some((r) => r[c.p] != null && str(r[c.p]) !== '' && numOf(r[c.p]) > 0));   // nur Ausgaben, die schon gespielt wurden
        if (act.length > M.nd) { warn.push(M.n + ': ' + act.length + ' Ausgaben in der Datei, es passen ' + M.nd + '; ' + act.slice(M.nd).map((c) => c.date).join(', ') + ' wurde(n) ignoriert.'); act = act.slice(0, M.nd); }
        cols[M.k] = { dated: act }; return;
      }
      const d = M.nd ? Array.from({ length: M.nd }, (_, i) => at(M.c.d(i + 1))) : [];
      cols[M.k] = { d: d, t: at(M.c.t), l: M.c.l ? at(M.c.l) : -1, kr: M.c.kr ? at(M.c.kr) : -1 };
      const need = 1 + (M.nd || 0) + (M.c.l ? 1 : 0) + (M.c.kr ? 1 : 0);
      const miss = d.filter((i) => i < 0).length + (cols[M.k].t < 0 ? 1 : 0) + (M.c.l && cols[M.k].l < 0 ? 1 : 0) + (M.c.kr && cols[M.k].kr < 0 ? 1 : 0);
      if (miss === need) warn.push(M.n + ': keine Spalten gefunden, die Disziplin bleibt leer.');
      else if (miss) warn.push(M.n + ': ' + miss + ' Spalte(n) fehlen (Tage, Gesamt, Zyklus davor oder Platz im Königreich).');
    });
    const out = [], seen = new Set(), dup = [], bad = [], mism = [], fresh = [], nodata = []; let nLeft = 0;
    rows.slice(1).forEach((r) => {
      const name = cleanName(r[iN]); if (!name) return;
      const key = flat(name); if (seen.has(key)) { dup.push(name); return; } seen.add(key);
      const lf = iS >= 0 ? leftOf(r[iS]) : null, ps = iP >= 0 ? fold(r[iP]) : '', m = {};
      MET_CSV.forEach((M) => {
        const cc = cols[M.k], cell = (i) => (i >= 0 && r[i] != null ? str(r[i]) : ''), val = (i) => { const c = cell(i); if (c === '') return null; const v = numOf(c); if (v == null) { bad.push(name + ' (' + M.n + ')'); return null; } return v; };
        if (M.dated) {
          const dd = cc.dated; if (!dd.length) return;
          const pts = dd.map((c) => val(c.p)), rk = dd.map((c) => val(c.k)); if (!pts.some((v) => v != null)) return;
          const dv = pts.map((v) => v || 0), kv = rk.map((v, i) => (dv[i] > 0 && v > 0 ? v : 0));
          while (dv.length < M.nd) { dv.push(0); kv.push(0); }
          const o2 = { d: dv, t: sum(dv) }; if (kv.some((v) => v > 0)) o2.kr = kv; m[M.k] = o2; return;
        }
        let d = null; if (M.nd) { const cells = cc.d.map(cell); if (cells.some((c) => c !== '')) d = cc.d.map((i) => val(i) || 0); }
        let tt = val(cc.t); const ll = val(cc.l), kk = M.c.kr ? val(cc.kr) : null;
        if (tt == null && d) tt = sum(d);
        else if (M.kd && d && sum(d) > tt) { tt = sum(d); fresh.push(name); }   // läuft die Vorbereitung noch, hinkt „gesamt“ im Export den Tagen hinterher: Die Summe der Tage ist der neuere Stand
        else if (tt != null && d && tt !== sum(d)) mism.push('„' + name + '“ (' + M.n + ': Tage ' + sum(d).toLocaleString('de-DE') + ', Gesamt ' + tt.toLocaleString('de-DE') + ')');
        if (tt == null && ll == null && !d) return;
        const o = {}; if (d) o.d = d; if (tt != null) o.t = tt; if (ll != null) o.l = ll; if (kk > 0) o.kr = [kk]; m[M.k] = o;
      });
      const p = { name: name, key: key, left: lf === true, ps: ps === 'joinedlater' || ps === 'spaeterbeigetreten' ? 'later' : ps === 'noscoreonrecord' || ps === 'keinwerterfasst' ? 'none' : '', m: {} };
      MET_CSV.forEach((M) => { if (m[M.k]) p.m[M.k] = { t: m[M.k].t != null ? m[M.k].t : null, l: m[M.k].l != null ? m[M.k].l : null, d: m[M.k].d || null, kr: m[M.k].kr || null }; });
      if (p.left) nLeft++;
      out.push(p);
    });
    if (!out.length) throw new Error('In der Datei stehen keine Spieler.');
    /* Die Legion je Mitglied (Kampfliste) und die Plätze der Kingdom-of-Power-Vorbereitung (KvK-Rangliste) stehen auch nicht im Export und bleiben ebenso erhalten.
       Die Ranglisten des Königreichs (Officer Project, Armament Competition, All Out) stehen nicht im Scorecard-Export: Ihre Punkte bleiben erhalten, wenn dieselbe Season erneut eingespielt wird. */
    const oldS = ALL ? ALL.SE.find((x) => x.n === season) : null, kept = [];
    if (oldS) {
      const oldBy = new Map(oldS.P.map((p) => [p.key, p])), now = new Set(out.map((p) => p.key));
      out.forEach((p) => { const o = oldBy.get(p.key); if (o) MET.forEach((M) => { const om = o.m[M.k], pm = p.m[M.k]; if (om && pm) { if (M.lg && om.g) pm.g = om.g; if (M.kd && om.kr) { pm.kr = om.kr; pm.kv = om.kv; } }
        if (M.ext && o.m[M.k]) p.m[M.k] = Object.assign({}, o.m[M.k]); else if (!M.ext && o.m[M.k] && o.m[M.k].kr && p.m[M.k] && !p.m[M.k].kr && p.m[M.k].t === o.m[M.k].t) p.m[M.k].kr = o.m[M.k].kr; }); });
      oldS.P.forEach((o) => { if (!now.has(o.key) && MET.some((M) => M.ext && o.m[M.k])) { const q = { name: o.name, key: o.key, left: false, ps: '', m: {}, gone: false }; MET.forEach((M) => { if (M.ext && o.m[M.k]) q.m[M.k] = Object.assign({}, o.m[M.k]); }); out.push(q); kept.push(o.name); } });
    }
    out.forEach((p) => { if (!Object.keys(p.m).length && p.ps !== 'later') nodata.push(p.name); });   // „Joined later“ = noch nicht in der Allianz: kein Hinweis nötig
    const sNew = { n: season, stamp: stamp, ev: oldS && oldS.ev ? Object.assign({}, oldS.ev) : {}, kg: oldS && oldS.kg ? Object.assign({}, oldS.kg) : {}, lg: oldS && oldS.lg ? Object.assign({}, oldS.lg) : {}, tot: oldS && oldS.tot ? Object.assign({}, oldS.tot) : {}, P: out };
    MET_CSV.forEach((M) => { if (M.dated) { const ds = cols[M.k].dated.map((c) => c.date); if (ds.length) sNew.ev[M.k] = ds; else delete sNew.ev[M.k]; } });
    MET_CSV.forEach((M) => { const n = out.filter((p) => p.m[M.k] && p.m[M.k].t > 0).length, nl = out.filter((p) => p.m[M.k] && p.m[M.k].l > 0).length; if (!n) warn.push(M.n + ': Keine Punkte in der Datei.'); else if (M.c.l && !nl) warn.push(M.n + ': Keine Werte für den Zyklus davor, es gibt dort keinen Vergleich.'); });
    const others = ALL ? ALL.SE.filter((x) => x.n !== season).map((x) => x.n) : [], had = ALL && ALL.SE.some((x) => x.n === season);
    warn.unshift(!ALL ? 'Season ' + season + ' ist die erste Season in der Datei.' : had ? 'Season ' + season + ' ersetzt die vorhandene Season ' + season + (others.length ? '. Die anderen Seasons (' + others.join(', ') + ') bleiben.' : '.') : 'Season ' + season + ' wird neu hinzugefügt. Vorhanden: ' + others.join(', ') + '.');
    const ref = ALL ? (ALL.SE.find((x) => x.n === season) || ALL.SE.filter((x) => x.n < season).pop()) : null;
    if (ref) {
      const old = new Set(ref.P.map((p) => p.key)), now = new Set(out.map((p) => p.key)), cmp = ref.n === season ? 'der bisherigen Season ' + season : 'Season ' + ref.n;
      const add = out.filter((p) => !old.has(p.key)).map((p) => p.name), del = ref.P.filter((p) => !now.has(p.key)).map((p) => p.name);
      if (add.length) warn.push(add.length + ' Name(n) neu gegenüber ' + cmp + ': ' + nameList(add) + '. Hat jemand den Namen geändert, fehlt sein Profilbild.');
      if (del.length) warn.push(del.length + ' Name(n) fehlen jetzt gegenüber ' + cmp + ': ' + nameList(del) + '.');
    }
    if (kept.length) warn.push((kept.length === 1 ? '1 Spieler steht' : kept.length + ' Spieler stehen') + ' nur in den Ranglisten des Königreichs, nicht im Export, und ' + (kept.length === 1 ? 'bleibt mit seinen' : 'bleiben mit ihren') + ' Event-Punkten erhalten: ' + nameList(kept) + '.');
    if (nLeft) warn.push(nLeft + ' Spieler haben den Status „Left“ (ausgetreten); sie zählen trotzdem mit und stehen als „ausgetreten“ in den Listen.');
    if (nodata.length) warn.push(nodata.length + ' Spieler ohne Punkte in allen Disziplinen: ' + nameList(nodata) + '.');
    if (mism.length) warn.push('Die Summe der Tage passt nicht zum Gesamtwert bei ' + mism.slice(0, 10).join(', ') + (mism.length > 10 ? ' und ' + (mism.length - 10) + ' weiteren' : '') + '. Es gilt der Gesamtwert aus dem Export.');
    if (fresh.length) warn.push('Kingdom of Power, Vorbereitung: Bei ' + fresh.length + ' Spieler(n) ist die Summe der Tage höher als „gesamt“ im Export (der Gesamtwert ist dort älter). Es gilt die Summe der Tage: ' + nameList(fresh) + '.');
    if (dup.length) warn.push('Doppelte Namen, der zweite Eintrag wurde übersprungen: ' + nameList(dup) + '.');
    if (bad.length) warn.push('Werte, die keine ganzen Zahlen sind, wurden ignoriert: ' + nameList(bad) + '.');
    return { s: sNew, warn: warn };
  }
  const aMsg = (m, err) => { const e = $('aMsg'); e.textContent = m; e.className = 'msg' + (err ? ' err' : ''); };
  function metaFromName(name) {
    const m = /season[-_ ]?(\d{1,3})/i.exec(name) || /(?:^|[-_ ])s(\d{1,3})(?=[-_ .])/i.exec(name), u = /updated-(\d{4})-(\d{2})-(\d{2})-(\d{2})(\d{2})-utc/i.exec(name);
    $('aSea').value = m ? String(+m[1]) : '';
    $('aStamp').value = u ? u[1] + '-' + u[2] + '-' + u[3] + 'T' + u[4] + ':' + u[5] : '';   // not in the file name: please fill in (never keep the value of the previous file)
  }
  function withSeason(all, sNew) {
    const SE = (all ? all.SE.filter((x) => x.n !== sNew.n) : []).concat([sNew]).sort((a, b) => a.n - b.n);
    return mkAll(SE, all ? all.W : [], all ? all.alliance : 'EVO', all ? all.source : 'Scorecard export', all ? all.note : '');
  }

  /* ---------- Hilfen für die Event-Ranglisten: Datum → Season, Namen ohne Zierzeichen ---------- */
  const DAY_MS = 86400000, SEA_DAYS = 28;
  const asciiKey = (s) => String(s).normalize('NFKD').toLowerCase().replace(/[^a-z0-9]/g, '');   // „Dartanian“ = „Dartanian ᚼ“ (Zierzeichen im Namen)
  const dMY = (day) => day.slice(8, 10) + '.' + day.slice(5, 7) + '.' + day.slice(0, 4);
  /* Season-Nummer eines Zeitpunkts (auch eine, die nicht in der Datei steht); 0 = passt zu keiner. */
  function seasonOfDate(ms, SE) {
    const last = SE.length - 1;
    for (let i = 0; i <= last; i++) {
      const s = SE[i]; if (!Number.isFinite(s.stamp)) continue;
      const start = i > 0 && SE[i - 1].n === s.n - 1 && Number.isFinite(SE[i - 1].stamp) ? SE[i - 1].stamp : s.stamp - SEA_DAYS * DAY_MS;
      if (ms > start && (ms <= s.stamp || (i === last && ms <= start + (SEA_DAYS + 7) * DAY_MS))) return s.n;
    }
    const f = SE[0], fs = f.stamp - SEA_DAYS * DAY_MS;
    return Number.isFinite(fs) && ms <= fs ? f.n - Math.ceil((fs - ms) / (SEA_DAYS * DAY_MS)) : 0;
  }
  /* ---------- Admin: Ranglisten des Königreichs einspielen (API) ----------
     Officer Project, Armament Competition und All Out stehen nicht im Scorecard-Export. Ihre Punkte kommen aus den Event-Ranglisten des Königreichs
     (API „event-scores“, je Ausgabe eine Antwort; es zählt die Rangliste „overall“). Eine Ausgabe ist ein Event-Durchgang (Officer Project und Armament
     Competition: bis zu vier je Season). Erfasst sind nur die Top 100 des Königreichs, gespeichert etwa zwei Stunden vor Ende: Wer darunter lag, hat hier
     keine Punkte (nicht null). Es zählen nur Zeilen, deren aktuelle Allianz die der Scorecard ist; Spieler-IDs werden nicht gelesen und nicht gespeichert. Aus allen 100 Zeilen einer Rangliste wird nur der Median je Ausgabe berechnet („kg“), keine Namen und keine Einzelwerte anderer Spieler.
     Das Datum der Ausgabe (Beginn, UTC) legt die Season fest, die Ausgaben stehen je Season in „ev“, die Punkte je Spieler in „d“ (gleiche Reihenfolge). */
  const EV_SLUG = { officer_project: 'officer', armament_competition: 'armament', all_out: 'allout', viking_vengeance: 'vikings' }, SG_SLUG = 'strongest_governor';   // Strongest Governor: nur der Platz im Königreich (die Punkte stehen im Scorecard-Export)
  /* Median der Gelisteten im Königreich: nur wenn die Rangliste vollständig ist (alle Zeilen, nicht nur die der eigenen Allianz); sonst 0 = nicht berechenbar */
  const kgOf = (bd) => { const cn = Number(bd.count), need = Number.isFinite(cn) && cn > 0 ? Math.min(cn, 100) : 100, a = bd.rows.map((r) => num(r && r.score)).filter((v) => v != null && v > 0).sort((x, y) => x - y); return a.length >= need ? Math.round(pctl(a, 0.5)) : 0; };
  /* vikings.json (Vikings-Seite, aus den Kampfberichten): je Event die Top 100 des Königreichs als [Kürzel, Name, Punkte], nach Punkten sortiert */
  const fromVikings = (e) => {
    const date = str(e && e.date).slice(0, 10), pl = e && e.ranking && Array.isArray(e.ranking.players) ? e.ranking.players : [];
    return { slug: 'viking_vengeance', date_key: date, begin_ts: Date.parse(date + 'T00:00:00Z') / 1000,
      boards: [{ key: 'overall', count: pl.length, rows: pl.map((p, i) => ({ rank: i + 1, score: p[2], current: { nick_name: p[1], alliance_abbr: p[0] } })) }] };
  };
  function eventsToData(text, all) {
    let raw; try { raw = JSON.parse(text); } catch (e) { raw = null; }
    const list = Array.isArray(raw) ? raw : raw && raw.vikings && Array.isArray(raw.events) ? raw.events.map(fromVikings) : raw && Array.isArray(raw.events) ? raw.events : raw && typeof raw === 'object' && raw.slug ? [raw] : null;
    if (!list || !list.length) throw new Error('Das ist keine Datei mit Event-Scores. Bitte die Antwort der API (eine, mehrere als Liste oder {"events":[…]}) als JSON nehmen.');
    const abbr = flat(all.alliance), warn = [], cp = (p) => { const m = {}; Object.keys(p.m).forEach((k) => { m[k] = Object.assign({}, p.m[k]); }); return Object.assign({}, p, { m: m }); };
    const SE = all.SE.map((s) => ({ n: s.n, stamp: s.stamp, ev: Object.assign({}, s.ev), kg: Object.assign({}, s.kg), tot: s.tot, lg: s.lg, live: s.live, P: s.P.map(cp) })), bySe = new Map(SE.map((s) => [s.n, s]));
    const look = new Map();
    const lk = (s) => { let o = look.get(s.n); if (!o) { o = { ex: new Map(s.P.map((p) => [p.key, p])), tol: new Map() }; s.P.forEach((p) => { const a = asciiKey(p.name); if (a) o.tol.set(a, (o.tol.get(a) || []).concat(p)); }); look.set(s.n, o); } return o; };
    const hasAny = (p) => MET.some((M) => p.m[M.k] && p.m[M.k].t > 0);
    const sgs = [], plan = new Map(), lines = [], ign = new Map(), bad = [], unm = new Map(), alias = new Set(), later = new Set(), dup = new Set(), nrows = { n: 0 };
    list.forEach((e) => {
      const slug = e && typeof e === 'object' ? str(e.slug) : '', k = EV_SLUG[slug];
      if (slug === SG_SLUG) {
        const bd = (Array.isArray(e.boards) ? e.boards : []).find((x) => x && x.key === 'overall'), bts = Number(e.begin_ts), n = Number.isFinite(bts) ? seasonOfDate(bts * 1000, SE) : 0;
        if (!bd || !Array.isArray(bd.rows) || !n || !bySe.has(n)) { bad.push('Strongest Governor ' + (str(e.date_key).slice(0, 10) || '?')); return; }
        const s = bySe.get(n), o = lk(s), rk = new Map(), sgOwn = new Set();
        bd.rows.forEach((r) => {
          const cu = r && r.current; if (!cu) return;
          const own = flat(cu.alliance_abbr == null ? '' : cu.alliance_abbr) === abbr, name = cleanName(cu.nick_name), rr = Math.round(num(r.rank)); if (!name || !(rr > 0)) return;
          let p = o.ex.get(flat(name)); if (!p && own) { const a = asciiKey(name), c = a ? o.tol.get(a) || [] : []; if (c.length === 1) p = c[0]; }
          if (!p || !p.m.gov || !(p.m.gov.t > 0)) return;   // nur Mitglieder mit Punkten im Scorecard-Export
          if (!rk.has(p) || (own && !sgOwn.has(p))) rk.set(p, rr); if (own) sgOwn.add(p);
        });
        sgs.push({ s: s, rk: rk, km: kgOf(bd), days: str(e.date_key).split('_').filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x)).slice(0, 2) }); lines.push('Strongest Governor → Season ' + n + ', Platz im Königreich für ' + rk.size + ' Mitglied(er)');
        return;
      }
      if (!k) { if (slug) ign.set(slug, (ign.get(slug) || 0) + 1); return; }
      const M = MET.find((x) => x.k === k), date = str(e.date_key).slice(0, 10), bts = Number(e.begin_ts);
      const bd = (Array.isArray(e.boards) ? e.boards : []).find((x) => x && x.key === 'overall');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(bts) || !bd || !Array.isArray(bd.rows)) { bad.push(M.n + ' ' + (date || '?')); return; }
      const n = seasonOfDate(bts * 1000, SE), tag = M.n + ' ' + dMY(date);
      if (!n || !bySe.has(n)) { lines.push(tag + ' passt zu keiner Season der Datei und wurde ignoriert'); return; }
      const s = bySe.get(n), o = lk(s), pts = new Map(), rks = new Map(), mine = new Set(); let cnt = 0;
      bd.rows.forEach((r) => {
        const cu = r && r.current; if (!cu) return;
        const own = flat(cu.alliance_abbr == null ? '' : cu.alliance_abbr) === abbr, name = cleanName(cu.nick_name), v = num(r.score); if (!name || v == null) return;
        /* Das Kürzel ist der Stand beim Abruf, nicht beim Event: Wer inzwischen ein anderes (oder keins) trägt, zählt, wenn der Name genau zu einem Mitglied der Season passt.
           Die tolerante Suche (ohne Zierzeichen) gilt nur für Zeilen mit dem eigenen Kürzel. */
        let p = o.ex.get(flat(name));
        if (!p && own) { const a = asciiKey(name), c = a ? o.tol.get(a) || [] : []; if (c.length === 1) { p = c[0]; alias.add('„' + name + '“ = „' + p.name + '“'); } }
        if (!p) { if (own) unm.set(name, n); return; }
        if (p.ps === 'later' && !hasAny(p)) { later.add(p.name); return; }
        nrows.n++;
        if (pts.has(p)) { dup.add(name); if ((own && !mine.has(p)) || (own === mine.has(p) && v > pts.get(p))) { pts.set(p, v); rks.set(p, Math.max(0, Math.round(num(r.rank)) || 0)); if (own) mine.add(p); } return; }
        if (own) mine.add(p);
        pts.set(p, v); rks.set(p, Math.max(0, Math.round(num(r.rank)) || 0)); cnt++;
      });
      const pk = k + '|' + n; let g = plan.get(pk); if (!g) { g = { M: M, n: n, s: s, eds: new Map(), rks: new Map() }; plan.set(pk, g); }
      g.eds.set(date, pts); g.rks.set(date, rks); (g.kgm || (g.kgm = new Map())).set(date, kgOf(bd));
      lines.push(tag + ' → Season ' + n + ', ' + cnt + ' Mitglied(er) in den Top 100');
    });
    if (!plan.size && !sgs.length) throw new Error('Keine passende Ausgabe gefunden. ' + (lines.length ? lines.join('; ') + '. ' : '') + 'Gelesen werden Officer Project, Armament Competition, All Out und die vikings.json der Vikings-Seite; die Season muss vorher in der Datei stehen.' + (bad.length ? ' Unbrauchbar: ' + bad.join(', ') + '.' : ''));
    /* je Event und Season: vorhandene und neue Ausgaben nach Datum zusammenführen, neu eingespielte Ausgaben ersetzen die alten */
    const touched = new Set(), over = [];
    plan.forEach((g) => {
      const M = g.M, s = g.s, old = (s.ev && s.ev[M.k]) || [], oldD = new Map(s.P.map((p) => [p, p.m[M.k] && p.m[M.k].d])), oldK = new Map(s.P.map((p) => [p, p.m[M.k] && p.m[M.k].kr]));
      let dates = Array.from(new Set(old.concat(Array.from(g.eds.keys())))).sort();
      if (dates.length > M.nd) { over.push(M.n + ' in Season ' + s.n + ': ' + dates.length + ' Ausgaben, es passen ' + M.nd + '; ' + dates.slice(M.nd).map(dMY).join(', ') + ' wurde(n) ignoriert'); dates = dates.slice(0, M.nd); }
      s.P.forEach((p) => {
        const dd = dates.map((dt) => { if (g.eds.has(dt)) return g.eds.get(dt).get(p) || 0; const i = old.indexOf(dt), od = oldD.get(p); return i >= 0 && od ? od[i] || 0 : 0; });
        while (dd.length < M.nd) dd.push(0);
        const kk = dates.map((dt, j) => { if (g.eds.has(dt)) return dd[j] > 0 ? g.rks.get(dt).get(p) || 0 : 0; const i = old.indexOf(dt), ok = oldK.get(p); return i >= 0 && ok ? ok[i] || 0 : 0; });
        while (kk.length < M.nd) kk.push(0);
        const tt = sum(dd), cur = p.m[M.k], l = cur && cur.l != null ? cur.l : null;
        if (tt > 0) p.m[M.k] = { t: tt, l: l, d: dd, kr: kk.some((v) => v > 0) ? kk : null }; else if (l != null) p.m[M.k] = { t: null, l: l, d: null, kr: null }; else delete p.m[M.k];
      });
      s.ev = Object.assign({}, s.ev); s.ev[M.k] = dates;
      const oldKg = (s.kg && s.kg[M.k]) || [], kgn = dates.map((dt) => { const v = g.kgm && g.kgm.get(dt); if (v > 0) return v; const i = old.indexOf(dt); return i >= 0 ? oldKg[i] || 0 : 0; });
      s.kg = Object.assign({}, s.kg); if (kgn.some((v) => v > 0)) s.kg[M.k] = kgn; else delete s.kg[M.k];
      touched.add(M.k + '|' + s.n); touched.add(M.k + '|' + (s.n + 1));
    });
    /* l: Punkte im Zyklus davor = t der Season davor, aber nur wenn diese vollständig erfasst ist (sonst wäre der Vergleich schief) */
    MET.filter((M) => M.ed).forEach((M) => {
      SE.forEach((s) => {
        if (!touched.has(M.k + '|' + s.n)) return;
        const pv = bySe.get(s.n - 1); if (!pv) return;
        const full = ((pv.ev && pv.ev[M.k]) || []).length >= (M.eds || 1), pm = new Map(pv.P.map((p) => [p.key, p]));
        s.P.forEach((p) => {
          const q = pm.get(p.key), v = full && q && q.m[M.k] && q.m[M.k].t > 0 ? q.m[M.k].t : null, cur = p.m[M.k];
          if (v != null) p.m[M.k] = { t: cur && cur.t != null ? cur.t : null, l: v, d: cur && cur.d ? cur.d : null, kr: cur && cur.kr ? cur.kr : null };
          else if (cur && cur.l != null) { if (cur.t == null) delete p.m[M.k]; else p.m[M.k] = { t: cur.t, l: null, d: cur.d || null, kr: cur.kr || null }; }
        });
      });
    });
    sgs.forEach((g) => { if (g.days.length) g.s.ev = Object.assign({}, g.s.ev, { gov: g.days }); g.s.P.forEach((p) => { const m = p.m.gov; if (m && m.t > 0) m.kr = g.rk.get(p) ? [g.rk.get(p)] : null; }); if (g.km > 0) { g.s.kg = Object.assign({}, g.s.kg); g.s.kg.gov = [g.km]; } touched.add('gov|' + g.s.n); });
    const pv = Array.from(plan.values()).sort((x, y) => y.n - x.n), ns = pv.map((g) => g.n).concat(sgs.map((g) => g.s.n)), sea = Math.max.apply(null, ns), first = pv.length ? pv[0].M.k : 'gov';
    warn.push('Event-Scores: ' + list.length + ' Antwort(en) gelesen, ' + nrows.n + ' Zeilen von Mitgliedern der Allianz ' + all.alliance + '. Zuordnung: ' + lines.join('; ') + '.');
    warn.push('Erfasst sind nur die Top 100 des Königreichs je Ausgabe: Wer darunter lag, hat keine Punkte (nicht null). Nur Mitglieder der jeweiligen Season.');
    over.forEach((w) => warn.push(w + '.'));
    if (ign.size) warn.push('Nicht gelesen (andere Events): ' + Array.from(ign.keys()).join(', ') + '. Die Punkte von Strongest Governor stehen im Scorecard-Export, aus der API kommt nur der Platz im Königreich.');
    if (unm.size) { const a = Array.from(unm.keys()); warn.push(a.length + ' Mitglied(er) der Allianz in den Ranglisten stehen nicht in der Scorecard der Season und wurden nicht übernommen: ' + nameList(a) + '.'); }
    if (later.size) warn.push(later.size + ' Spieler mit „Joined later“ ohne andere Punkte wurden nicht übernommen (ihre Punkte stammen aus der Zeit vor dem Beitritt): ' + nameList(Array.from(later)) + '.');
    if (alias.size) warn.push('Namen zugeordnet (der Name weicht nur in Sonderzeichen ab): ' + Array.from(alias).slice(0, 10).join(', ') + (alias.size > 10 ? ' und ' + (alias.size - 10) + ' weitere' : '') + '.');
    if (dup.size) warn.push('Mehrfach in einer Rangliste, der höhere Wert gilt: ' + nameList(Array.from(dup)) + '.');
    if (bad.length) warn.push('Unbrauchbare Einträge (Datum, Beginn oder Rangliste „overall“ fehlt) wurden ignoriert: ' + bad.join(', ') + '.');
    MET.filter((M) => M.ed).forEach((M) => SE.forEach((s) => { if (touched.has(M.k + '|' + s.n) && plan.has(M.k + '|' + s.n)) { const got = ((s.ev && s.ev[M.k]) || []).length; if (M.eds && got < M.eds) warn.push(M.n + ', Season ' + s.n + ': erst ' + got + ' von ' + M.eds + ' Ausgaben erfasst, daher kein Vergleich mit dem Zyklus davor.'); } }));
    return { all: mkAll(SE, all.W, all.alliance, all.source, all.note), warn: warn, sea: sea, metric: first };
  }
  /* ---------- Admin: Kampfliste (…-battles.csv) und KvK-Rangliste (kvk-prep-….csv) ----------
     Beide ergänzen eine Season, die schon in der Datei steht; sie werden an ihren Spaltenköpfen erkannt. Spieler-IDs werden nicht gelesen. */
  const csvHead = (text) => { try { return (parseCSV(text.slice(0, 4000))[0] || []).map(fold); } catch (e) { return []; } };
  const hasH = (H, names) => H.findIndex((h) => names.indexOf(h) >= 0);
  const isBattles = (H) => hasH(H, ['ereignis', 'event']) >= 0 && hasH(H, ['legion']) >= 0;
  const isKvk = (H) => hasH(H, ['tag', 'day']) >= 0 && hasH(H, ['rang', 'rank']) >= 0 && hasH(H, ['koenigreich', 'kingdom']) >= 0;
  const copySea = (all, n) => { const s = all && all.SE.find((x) => x.n === n); if (!s) throw new Error('Season ' + n + ' steht noch nicht in der Datei. Bitte zuerst den Scorecard-Export dieser Season einspielen.');
    return Object.assign({}, s, { ev: Object.assign({}, s.ev), lg: Object.assign({}, s.lg), P: s.P.map((p) => { const m = {}; Object.keys(p.m).forEach((k) => { m[k] = Object.assign({}, p.m[k]); }); return Object.assign({}, p, { m: m }); }) }); };
  const LG_EV = { dreiallianzwettkampf: 'clash', triallianceclash: 'clash', schwertlandshowdown: 'sword', swordlandshowdown: 'sword' };
  /* Kampfliste: eine Zeile je Mitglied und Kampf. Daraus kommen die Legion (Punkte je Legion) und die Kampftage; die Punkte selbst bleiben die aus dem Export. */
  function battlesToData(text, n) {
    const rows = parseCSV(text), H = rows[0].map(fold), s = copySea(ALL, n), warn = [], by = new Map(s.P.map((p) => [p.key, p]));
    const iE = hasH(H, ['ereignis', 'event']), iL = hasH(H, ['legion']), iD = H.findIndex((h) => /^(datum|date|battledate)/.test(h)), iP = hasH(H, ['punkte', 'points', 'score']), iN = hasH(H, ['spielername', 'name', 'playername', 'spieler', 'player', 'governor', 'gouverneur']);
    if (iD < 0 || iP < 0 || iN < 0) throw new Error('In der Kampfliste fehlt eine Spalte (Name, Datum oder Punkte).');
    const acc = {}, unm = new Set();
    rows.slice(1).forEach((r) => {
      const k = LG_EV[fold(r[iE])]; if (!k) return;
      const day = (/\d{4}-\d{2}-\d{2}/.exec(r[iD]) || [''])[0], v = numOf(r[iP]) || 0, L = parseInt(r[iL], 10), a = acc[k] || (acc[k] = { days: new Set(), lg: new Set(), P: new Map() });
      if (!day) return; a.days.add(day); if (L === 1 || L === 2) a.lg.add(day);
      if (!(v > 0)) return;
      const name = cleanName(r[iN]), p = by.get(flat(name)); if (!p) { unm.add(name); return; }
      const o = a.P.get(p) || { t: 0, g: [0, 0] }; o.t += v; if (L === 1 || L === 2) o.g[L - 1] += v; a.P.set(p, o);
    });
    const ks = Object.keys(acc).filter((k) => acc[k].P.size); if (!ks.length) throw new Error('In der Kampfliste stehen keine Punkte aus Tri-Alliance Clash oder Swordland Showdown.');
    ks.forEach((k) => {
      const M = MET.find((x) => x.k === k), a = acc[k], days = Array.from(a.days).sort(), lg = Array.from(a.lg).sort(), diff = [];
      s.ev[k] = days; if (lg.length) s.lg[k] = lg; else delete s.lg[k];
      s.P.forEach((p) => { const m = p.m[k], o = a.P.get(p); if (m) delete m.g; if (!o) { if (m && m.t > 0) diff.push(p.name); return; } if (!m || m.t !== o.t) diff.push(p.name); if (m && o.g[0] + o.g[1] > 0) m.g = o.g; });
      warn.push(M.n + ': Kämpfe am ' + days.map(dMY).join(', ') + '; Legion bekannt ' + (lg.length === days.length ? 'für alle' : lg.length ? 'nur für ' + lg.map(dMY).join(', ') : 'für keinen') + '.' + (diff.length ? ' Die Summe der Kämpfe passt nicht zum Export bei ' + nameList(diff) + '.' : ''));
    });
    if (unm.size) warn.push(unm.size + ' Name(n) aus der Kampfliste stehen nicht in Season ' + n + ': ' + nameList(Array.from(unm)) + '.');
    return { s: s, warn: warn, metric: ks[0], what: 'Legionen für ' + ks.map((k) => MET.find((x) => x.k === k).n).join(' und ') };
  }
  /* KvK-Rangliste der Kingdom-of-Power-Vorbereitung: je Tag die Top 200 beider Königreiche (Stand etwa zwei Stunden vor Tagesende). Gespeichert werden je Mitglied der Platz im
     eigenen Königreich (aus der Reihenfolge der Zeilen dieses Königreichs) und die Punkte zu diesem Stand; von anderen Spielern nichts. Die Zeilen „Gesamt“ werden nicht gelesen.
     „Kampfphase“ (Endstand) gibt den Platz beim Kampf; fehlen dort im Export die Punkte eines Mitglieds, kommen sie von hier. Wer erst später beitrat, zählt nicht.
     Trug ein Mitglied an dem Tag ein anderes Kürzel, zählt der Platz, wenn die Punkte zum Export passen. */
  function kvkToData(text, n) {
    const rows = parseCSV(text), H = rows[0].map(fold), s = copySea(ALL, n), warn = [], M = MET.find((x) => x.kd), abbr = flat(ALL.alliance);
    const iT = hasH(H, ['tag', 'day']), iR = hasH(H, ['rang', 'rank']), iK = hasH(H, ['koenigreich', 'kingdom']), iP = hasH(H, ['punkte', 'points', 'score']), iN = hasH(H, ['gouverneur', 'governor', 'spielername', 'name', 'player']), iA = H.findIndex((h) => /^(allianz|alliance)/.test(h));
    if (iP < 0 || iN < 0 || iA < 0) throw new Error('In der KvK-Rangliste fehlt eine Spalte (Gouverneur, Allianzkürzel oder Punkte).');
    const all = rows.slice(1).map((r) => ({ d: +(/^(?:tag|day)(\d)$/.exec(fold(r[iT])) || [0, 0])[1] || (/^(kampfphase|battlephase|kampf|battle)$/.test(fold(r[iT])) ? M.nd + 1 : 0), r: numOf(r[iR]) || 0, k: str(r[iK]), v: numOf(r[iP]) || 0, name: cleanName(r[iN]), own: flat(r[iA]) === abbr })).filter((x) => x.d >= 1 && x.d <= M.nd + 1 && x.r > 0 && x.v > 0);
    const cnt = new Map(); all.forEach((x) => { if (x.own) cnt.set(x.k, (cnt.get(x.k) || 0) + 1); });
    const home = Array.from(cnt).sort((a, b) => b[1] - a[1])[0]; if (!home) throw new Error('In der KvK-Rangliste steht niemand aus ' + ALL.alliance + '.');
    const ex = new Map(s.P.map((p) => [p.key, p])), tol = new Map(); s.P.forEach((p) => { const a = asciiKey(p.name); if (a) tol.set(a, (tol.get(a) || []).concat(p)); });
    const unm = new Set(), hits = []; let days = 0;
    const B = MET.find((x) => x.kd && !x.nd), who = (x) => { const p = ex.get(flat(x.name)); if (p || !x.own) return p; const a = tol.get(asciiKey(x.name)) || []; return a.length === 1 ? a[0] : null; };
    const fits = (v, ref) => ref > 0 && v <= ref && v >= ref * 0.7, late = [], add = [];
    for (let d = 1; d <= M.nd + 1; d++) {
      const E = d > M.nd ? B : M, i0 = E === B ? 0 : d - 1, L = all.filter((x) => x.d === d && x.k === home[0]).sort((a, b) => a.r - b.r); if (!L.length) continue; days++;
      s.P.forEach((p) => { const m = p.m[E.k]; if (m && m.kr) { m.kr = m.kr.slice(); m.kr[i0] = 0; if (E === M) { m.kv = (m.kv || []).slice(); m.kv[i0] = 0; } } });
      let c = 0;
      L.forEach((x, i) => {
        const p = who(x); if (!p) { if (x.own) unm.add(x.name); return; }
        let m = p.m[E.k];
        if (!x.own && !(m && fits(x.v, E === M ? m.d && m.d[i0] : m.t))) return;
        if (!m || !(m.t > 0)) {
          if (p.ps === 'later') { if (late.indexOf(p.name) < 0) late.push(p.name); return; }
          if (E === M) { unm.add(x.name); return; }
          m = p.m[E.k] = Object.assign({ l: null, d: null, kr: null }, m, { t: x.v }); add.push(p.name);
        }
        const z = () => Array.from({ length: E.nd || 1 }, () => 0); m.kr = m.kr || z(); m.kr[i0] = i + 1; if (E === M) { m.kv = m.kv || z(); m.kv[i0] = x.v; } c++;
      });
      hits.push((E === B ? 'Kampf' : 'Tag ' + d) + ': ' + c);
    }
    if (!days) throw new Error('In der KvK-Rangliste stehen keine einzelnen Tage.');
    s.P.forEach((p) => [M, B].forEach((E) => { const m = p.m[E.k]; if (m && m.kr && !m.kr.some((v) => v > 0)) { m.kr = null; delete m.kv; } }));
    if (add.length) warn.push(B.n + ': Punkte aus der Rangliste ergänzt, weil sie im Export fehlen: ' + nameList(add) + '.');
    if (late.length) warn.push('Erst später beigetreten, deshalb nicht gezählt: ' + nameList(late) + '.');
    warn.push(M.n + ': Platz im Königreich für Mitglieder aus den Top 200 beider Königreiche (' + hits.join(', ') + '). Die Punkte im Export sind höher, wenn nach dem Stand der Rangliste noch welche dazukamen.');
    if (unm.size) warn.push('Nicht in Season ' + n + ' gefunden: ' + nameList(Array.from(unm)) + '.');
    return { s: s, warn: warn, metric: M.k, what: 'Plätze im Königreich für ' + M.n };
  }
  /* Kampfliste oder KvK-Rangliste übernehmen (gleiches Feld wie der Scorecard-Export) */
  function applyExtra(text, n, fn) {
    if (!ALL) { aMsg('Es sind noch keine Scorecard-Daten geladen.', true); return; }
    let res; try { res = fn(text, n); } catch (e) { aMsg(e.message, true); return; }
    if (!S.base && S.mode !== 'preview') S.base = { data: ALL, mode: S.mode };
    S.warn = res.warn; S.mode = 'preview'; S.err = ''; S.sea = S.want = n; S.metric = res.metric; S.sort = res.metric; S.dir = -1; S.lg = 0; resetSel();
    show(withSeason(ALL, res.s), 'preview');
    aMsg('Vorschau steht oben (Season ' + n + '): ' + res.what + '. Passt alles, „scorecard.json herunterladen“ tippen und die Datei hochladen.', false);
  }
  function applyAdmin() {
    const text = $('aIn').value, n = parseInt($('aSea').value, 10), st = $('aStamp').value;
    if (!text.trim()) { aMsg('Bitte zuerst eine Datei wählen oder den Inhalt einfügen.', true); return; }
    if (!(n >= 1 && n <= 999)) { aMsg('Bitte die Season-Nummer eintragen (z. B. 25).', true); return; }
    const hd = csvHead(text); if (isBattles(hd)) { applyExtra(text, n, battlesToData); return; } if (isKvk(hd)) { applyExtra(text, n, kvkToData); return; }
    const ms = parseIso(st + (st.length === 16 ? ':00Z' : 'Z'));
    if (!Number.isFinite(ms)) { aMsg('Bitte den Stand der Scorecard eintragen (Datum und Uhrzeit in UTC, steht im Dateinamen).', true); return; }
    if (!S.base && ALL && S.mode !== 'preview') S.base = { data: ALL, mode: S.mode };
    let res; try { res = csvToData(text, n, ms); } catch (e) { aMsg(e.message, true); return; }
    const all = withSeason(ALL, res.s);
    S.warn = res.warn; S.mode = 'preview'; S.err = ''; S.sea = S.want = n; resetSel();
    show(all, 'preview');
    aMsg('Vorschau steht oben (Season ' + n + '). Passt alles, „scorecard.json herunterladen“ tippen und die Datei hochladen. ' + res.s.P.length + ' Spieler eingelesen, die Datei hat jetzt ' + all.SE.length + ' Season(s).', false);
  }
  function applyEvents() {
    const text = $('eIn').value;
    if (!text.trim()) { aMsg('Bitte zuerst die Event-Scores wählen oder den Inhalt einfügen.', true); return; }
    if (!ALL) { aMsg('Es sind noch keine Scorecard-Daten geladen.', true); return; }
    if (!S.base && S.mode !== 'preview') S.base = { data: ALL, mode: S.mode };
    let res; try { res = eventsToData(text, ALL); } catch (e) { aMsg(e.message, true); return; }
    S.warn = res.warn; S.mode = 'preview'; S.err = ''; S.sea = S.want = res.sea; S.metric = res.metric; S.sort = res.metric; S.dir = -1; resetSel();
    show(res.all, 'preview');
    aMsg('Vorschau steht oben (Season ' + res.sea + '). Passt alles, „scorecard.json herunterladen“ tippen und die Datei hochladen.', false);
  }
  function exitPreview() {
    if (S.mode !== 'preview') { aMsg('Es ist keine Vorschau aktiv.', false); return; }
    S.warn = []; const b = S.base; S.base = null; S.mode = 'loading';
    if (b && b.data) show(b.data, b.mode); else { ALL = null; D = null; S.data = null; load(); }
    aMsg('Vorschau beendet.', false);
  }
  function download(name, text) { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); }
  async function copyText(txt) { try { await navigator.clipboard.writeText(txt); return true; } catch (e) { const ta = document.createElement('textarea'); ta.value = txt; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); let ok = false; try { ok = document.execCommand('copy'); } catch (x) { ok = false; } ta.remove(); return ok; } }

  /* ---------- Ereignisse ---------- */
  function setMetric(k) {
    if (S.tab === 'pl') S.pk = curPk();   // das gezeigte Mitglied bleibt, auch wenn es nicht selbst gewählt war (sonst käme der Beste des neuen Events)
    S.metric = k; S.lg = 0; resetSel(); S.sort = k; S.dir = -1;
    const n = seaFor(k); if (n !== S.sea) { S.sea = n; selectSeason(); calc(); renderAll(); $('srLive').textContent = t('m_' + k) + ', ' + seaT(); return; }   // das Event hat in der gezeigten Season keine Punkte
    renderEv(); renderDetail(); renderPlayer(); renderTop(); renderChange(); renderPart(); renderKc(); balanceCols(); glideIn();
  }
  /* Tag oder Ausgabe wählen (-1 = Summe): Säulen und die Liste darunter zeigen dasselbe */
  function setDay(n) {
    const c = C[S.metric];
    if (c.hasK) { S.kKey = dayKey(); S.kEd = n; S.kAll = false; } else { S.dKey = dayKey(); S.dSel = n; S.topAll = false; S.mark = ''; }
    if (c.kd) { S.kKey = dayKey(); S.kEd = n; S.kAll = false; }   // Kingdom of Power: die Liste „im Königreich“ zeigt denselben Tag, soweit erfasst
    S.hl = ''; keepFocus($('dBody'), renderDetail); if (c.hasK || c.kd) renderKc(); if (!c.hasK) renderTop(); glideIn();
  }
  /* Legion wählen (0 = alle, noch einmal antippen hebt die Auswahl auf): Kennzahlen, Top 10 und Veränderung zeigen nur diese Legion */
  function setLegion(n) {
    S.lg = S.lg === n ? 0 : n; S.mark = ''; S.topAll = false; S.hl = '';
    keepFocus($('eBody'), renderDetail); renderTop(); renderChange(); balanceCols(); glideIn();
    $('srLive').textContent = (S.lg ? t('lgN', { n: S.lg }) : t('seaAllS')) + ': ' + fmtC(viewC().sum);
  }
  /* zu einer Karte oder Stelle springen, der Fokus geht mit */
  function go(el, block) { if (!el) return; if (!el.matches('button,summary')) el.tabIndex = -1; el.scrollIntoView({ block: block || 'start', behavior: calm() ? 'auto' : 'smooth' }); el.focus({ preventScroll: true }); }
  /* neues Event oder neue Season: nach oben zur Überschrift mit der Auswahl, dort steht das Ergebnis */
  function goTop() { $('eCard').scrollIntoView({ block: 'start' }); $('eCard').tabIndex = -1; $('eCard').focus({ preventScroll: true }); }
  /* Tipp auf eine Kachel */
  function statGo(k) {
    const c = viewC(), list = () => $(c.hasK ? 'kCard' : 'tCard2');
    if (k === 'best') selectPlayer(c.best.p.key);
    else if (k === 'sum') go(list());
    else if (k === 'n' && c.L) { S.topAll = true; renderTop(); go(list()); }   // eine Legion: ihre Mitglieder statt „ohne Punkte“
    else if (k === 'n') { $('pFold').open = true; const f = $('pBody').querySelector('.sc-fold'); if (f) { f.open = true; S.nonOpen = true; go(f.querySelector('summary')); } else go($('pCard2')); }
    else if (c.hasK) go(list());   // Median: die Rangliste des Königreichs
    else if (k === 'med') { setDay(-1); S.topAll = true; S.mark = k; renderTop(); go($('tBody').querySelector('.sc-mark'), 'center'); }
  }
  function setSeason(n) { if (!ALL || n === S.sea || !(n === ALLSEA ? ALL.SE.length > 1 : ALL.SE.some((x) => x.n === n))) return; S.sea = S.want = n; resetSel(); selectSeason(); calc(); renderAll(); }
  const openFrom = (ev, sel) => { const b = ev.target.closest(sel); if (b && b.dataset.k) selectPlayer(b.dataset.k); return !!b; };
  function bind() {
    $('sBody').addEventListener('toggle', (ev) => { if (ev.target.classList && ev.target.classList.contains('sc-pno')) S.noOpen = ev.target.open; }, true);
    $('pBody').addEventListener('toggle', (ev) => { if (ev.target.classList && ev.target.classList.contains('sc-fold')) S.nonOpen = ev.target.open; }, true);
    $('tBody').addEventListener('click', (ev) => { if (ev.target.closest('[data-dx]')) { setDay(-1); const b = $('tBody').querySelector('button'); if (b) b.focus({ preventScroll: true }); return; } if (ev.target.closest('#topMore')) { S.topAll = !S.topAll; S.mark = ''; renderTop(); return; } openFrom(ev, '.gw-row'); });
    $('cBody').addEventListener('click', (ev) => {
      openFrom(ev, '.sc-ch');
    });
    $('kBody').addEventListener('click', (ev) => {
      const e = ev.target.closest('button[data-e]'); if (e) { if (C[S.metric].kd) { S.kKey = dayKey(); S.kEd = +e.dataset.e; S.kAll = false; renderKc(); glideIn(); } else setDay(+e.dataset.e); const b = $('kBody').querySelector('[data-e="' + e.dataset.e + '"]'); if (b) b.focus({ preventScroll: true }); return; }
      const st = ev.target.closest('[data-st]');
      if (st) {
        const k = st.dataset.st, c = C[S.metric];
        if (k === 'km') { S.kInf = !S.kInf; keepFocus($('kBody'), renderKc); glideIn(true); }
        else if (k === 'kn') { S.kAll = !S.kAll; keepFocus($('kBody'), renderKc); glideIn(true); }
        else { const e2 = kcEds(c), r = e2[S.kEd >= 0 && S.kEd < e2.length ? S.kEd : kcLast(e2)]; if (r && r[0]) selectPlayer(r[0].x.p.key); }
        return;
      }
      if (ev.target.closest('#kMore')) { S.kAll = !S.kAll; renderKc(); const m = $('kMore'); if (m) m.focus(); return; }
      openFrom(ev, '.gw-row');
    });
    $('pBody').addEventListener('click', (ev) => { const m = ev.target.closest('.sc-pr[data-m]'); if (m) { if (m.dataset.m !== S.metric) setMetric(m.dataset.m); goTop(); return; } openFrom(ev, '.sc-chip'); });
    $('eBody').addEventListener('click', (ev) => {
      const lg = ev.target.closest('[data-lg]'); if (lg) { setLegion(+lg.dataset.lg); return; }
      const se = ev.target.closest('[data-sea]'); if (se) { if (S.tab === 'pl') S.pk = curPk(); keepFocus($('eBody'), () => setSeason(+se.dataset.sea)); }   // das gezeigte Mitglied bleibt
    });
    $('dBody').addEventListener('click', (ev) => {
      const at = (q) => ev.target.closest(q);
      const d = at('button[data-d]'); if (d) { const n = +d.dataset.d; setDay(n === daySel(C[S.metric]) ? -1 : n); return; }
      const st = at('[data-st]'); if (st) { statGo(st.dataset.st); return; }
      const se = at('[data-sea]'); if (se) { setSeason(+se.dataset.sea); goTop(); return; }   // Säule einer Season („Alle Seasons“)
      if (at('[data-go]')) { go($(C[S.metric].hasK ? 'kCard' : 'tCard2')); return; }
      openFrom(ev, '.sc-chip');
    });
    bindBar(); bindHof();
    $('langG').addEventListener('click', (ev) => { const b = ev.target.closest('button[data-lang]'); if (!b || !I18N[b.dataset.lang]) return; LANG = b.dataset.lang; lsSet('crowth:lang', LANG); if (ALL) { renderAll(); } else renderStatic(); });
    $('howBtn').addEventListener('click', () => { const h = $('how'), open = $('howBtn').getAttribute('aria-expanded') !== 'true'; $('howBtn').setAttribute('aria-expanded', String(open));
      if (!open) { popOut(h.firstElementChild, () => { h.hidden = true; }); return; }
      clearTimeout(popT.get(h.firstElementChild)); h.hidden = false; renderStatic(); popFrom(h.firstElementChild, $('howBtn')); });
    let rt = 0, rw = innerWidth; window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (innerWidth === rw) return; rw = innerWidth;   /* nur bei neuer Breite: am Handy ändert die Adressleiste ständig die Höhe */
      if (D && !$('content').hidden) balanceCols(); glideAll(true); }, 150); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => glideAll(true));
    $('retry').addEventListener('click', () => load(true));
    $('aFile').addEventListener('change', () => { const f = $('aFile').files && $('aFile').files[0]; if (!f) return; metaFromName(f.name); const rd = new FileReader(); rd.onload = () => { $('aIn').value = String(rd.result || ''); aMsg('Datei „' + f.name + '“ gelesen. Season und Stand bitte prüfen, dann „Übernehmen (Vorschau)“.', false); }; rd.onerror = () => aMsg('Die Datei konnte nicht gelesen werden.', true); rd.readAsText(f); });
    $('eFile').addEventListener('change', () => { const f = $('eFile').files && $('eFile').files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => { $('eIn').value = String(rd.result || ''); aMsg('Datei „' + f.name + '“ gelesen. Jetzt „Event-Scores übernehmen (Vorschau)“ tippen.', false); }; rd.onerror = () => aMsg('Die Datei konnte nicht gelesen werden.', true); rd.readAsText(f); });
    $('eApply').addEventListener('click', applyEvents); $('eExit').addEventListener('click', exitPreview);
    $('aApply').addEventListener('click', applyAdmin); $('aExit').addEventListener('click', exitPreview);
    $('aDl').addEventListener('click', () => { if (!ALL) { aMsg('Es sind noch keine Daten geladen.', true); return; } download('scorecard.json', serialize(ALL)); aMsg(S.mode === 'preview' ? 'scorecard.json heruntergeladen. Jetzt dort hochladen, wo scorecard.html liegt.' : 'scorecard.json heruntergeladen (die aktuell gezeigten Daten).', false); });
    $('aJson').addEventListener('click', async () => { if (!ALL) { aMsg('Es sind noch keine Daten geladen.', true); return; } aMsg(await copyText(serialize(ALL)) ? 'JSON kopiert. Zum Auffrischen der Offline-Kopie zwischen FALLBACK_DATA:START und FALLBACK_DATA:END einfügen.' : 'Kopieren nicht möglich. Bitte „scorecard.json herunterladen“ nehmen.', false); });
    const admVis = () => { const on = /^#admin$/i.test(location.hash); $('adm').hidden = !on; if (on) $('adm').scrollIntoView({ block: 'nearest' }); };
    admVis(); window.addEventListener('hashchange', admVis);
    if (AUTO_REFRESH_MIN > 0) setInterval(() => { if (!document.hidden && S.mode !== 'preview') load(); }, AUTO_REFRESH_MIN * 60000);
  }

  window.__scBooted = true;
  bind(); renderStatic();
  if (!DATA_URL) { const fb = SC_CFG.fbOk && SC_CFG.fb ? tryNorm(SC_CFG.fb) : null; if (fb) show(fb, 'embedded'); else fatal(t('fatal')); }
  else load();
})();
