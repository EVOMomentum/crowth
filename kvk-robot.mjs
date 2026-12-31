/* KvK-Roboter: holt im laufenden KvK die Punkte und legt sie im Zweig kvk-live ab,
   wo die Seite kvk.html sie liest. Geheimnis im Repo: KVK_API_KEY. */
import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
const API = 'https://api.mightpulse.com/v1/kingdoms/447/kvk', KEY = (process.env.KVK_API_KEY || '').trim();
const MIN = 60e3, ENDE = Date.now() + (+process.env.KVK_MINUTEN || 340) * MIN, EINMAL = !!process.env.KVK_EINMAL;
const sag = (t) => console.log(new Date().toISOString().slice(11, 19), t), warte = (ms) => new Promise((r) => setTimeout(r, ms));

// KvK alle 28 Tage, Montag bis Samstag; davor und danach gar nichts abrufen
const tag = Math.floor((Date.now() - Date.UTC(2026, 11, 28)) / 864e5), t28 = ((tag % 28) + 28) % 28;
if (t28 > 5) { sag('Kein KvK in dieser Woche.'); process.exit(0); }
if (!KEY) { console.log('::warning::Das Geheimnis KVK_API_KEY fehlt noch (Settings, Secrets and variables, Actions).'); process.exit(0); }

async function api(pfad, muss) {
  const r = await fetch(API + pfad, { headers: { Authorization: 'Bearer ' + KEY, Accept: 'application/json' }, signal: AbortSignal.timeout(20000) });
  if (r.ok) return r.json();
  if (!muss && r.status === 404) return null;
  throw Object.assign(new Error('API ' + r.status), { status: r.status });
}
const st = (x) => ({ Ended: 'end', 'In Progress': 'live' })[x.status] || 'next';
/* Von 447 Name, Allianz, Punkte, Platz; vom Gegner nur Summen. Keine IDs, keine Bildadressen. */
async function block(ph, us, them, s, names) {
  const q = '&phase=' + ph + '&scope=pair&limit=200', [P, A] = await Promise.all([api('/ranks?type=players' + q), api('/ranks?type=alliances' + q)]);
  const wir = (P?.rows || []).filter((r) => r.kid === 447).sort((a, b) => a.pair_rank - b.pair_rank), al = (A?.rows || []).filter((r) => r.kid === 447).sort((a, b) => b.score - a.score);
  for (const r of al) names[r.abbr] = r.name;
  return { us, them, n: wir.length, al: al.map((r) => [r.abbr, r.score]), pl: wir.map((r) => [r.nick_name, r.alliance_abbr || '', r.score, r.pair_rank]), st: s };
}
async function alles(sc) {
  const names = {}, fertig = sc.days.every((x) => st(x) === 'end');
  const [total, ...days] = await Promise.all([block('overall', sc.score, sc.opponent_score, fertig ? 'end' : 'live', names),
    ...sc.days.map((x) => st(x) === 'next' ? null : block('day_' + x.day, x.kingdom_score, x.opponent_score, st(x), names))]);
  return { stand: sc.updated_at.slice(0, 16) + 'Z', names, s: { n: sc.season, opp: sc.opponent, start: new Date(sc.days[0].begin_ts * 1000).toISOString().slice(0, 10), full: true, total, days, battle: null } };
}
const git = (a, input) => execFileSync('git', a, { input, encoding: 'utf8', env: { ...process.env, GIT_AUTHOR_NAME: 'KvK-Roboter', GIT_AUTHOR_EMAIL: 'kvk-robot@users.noreply.github.com', GIT_COMMITTER_NAME: 'KvK-Roboter', GIT_COMMITTER_EMAIL: 'kvk-robot@users.noreply.github.com' } }).trim();
/* Immer nur ein einziger Commit im Zweig, damit nichts anwächst */
function ablegen(t) {
  const c = git(['commit-tree', git(['mktree'], '100644 blob ' + git(['hash-object', '-w', '--stdin'], t) + '\tkvk-live.json\n'), '-m', 'KvK-Stand']);
  git(['push', '-q', '-f', 'origin', c + ':refs/heads/kvk-live']);
}
let alt = '', fehler = 0;
for (;;) {
  try {
    const sc = await api('/scores', true);
    if (sc.updated_at > alt) { ablegen(JSON.stringify(await alles(sc))); alt = sc.updated_at; sag('Neuer Stand abgelegt.'); }
    fehler = 0;
    if (sc.days.every((x) => st(x) === 'end')) { sag('Vorbereitung beendet, Endstand abgelegt.'); break; }
  } catch (e) {
    fehler++; sag('Fehler: ' + (e.status ? e.message : e.name));
    if (e.status === 401 || e.status === 403) { console.log('::error::Der API-Schlüssel wird nicht angenommen.'); process.exit(1); }
    if (fehler > 20) process.exit(1);
  }
  if (EINMAL) break;
  // Laufzeit um, KvK läuft noch: die Ablösung anfordern, weil GitHubs Zeitplan nicht verlässlich auslöst
  if (Date.now() + MIN > ENDE) { if (process.env.GITHUB_ENV) appendFileSync(process.env.GITHUB_ENV, 'WEITER=1\n'); break; }
  // Neue Punkte sind etwa 5 Minuten nach dem letzten Stand fällig: ab 4 Minuten alle 15 Sekunden nachsehen
  await warte(fehler ? MIN * Math.min(1 + fehler, 5) : alt && Date.now() - Date.parse(alt) > 4 * MIN ? 15e3 : MIN);
}
