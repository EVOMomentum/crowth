/* KvK-Roboter: holt im laufenden KvK die Punkte und legt sie verschlüsselt im Zweig kvk-live ab.
   Lesen kann sie nur die Seite kvk.html mit Passwort. Geheimnis im Repo: KVK_API_KEY. */
import { execFileSync } from 'node:child_process';
const API = 'https://api.mightpulse.com/v1/kingdoms/447/kvk', KEY = (process.env.KVK_API_KEY || '').trim();
const MIN = 60e3, ENDE = Date.now() + (+process.env.KVK_MINUTEN || 340) * MIN, EINMAL = !!process.env.KVK_EINMAL;
const PUB = 'MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEA2VSz1uNFiff6alfwWIY1pP1fl9VEDymODEO0jF0AA5QmJo5DoPEiXp9UZ2pnHT5+AzyohLAS81bfKUTVX/Po6AM6foaBHzkWuLJ2N3uBnBgMqM5TdoLRwsy7C/g1viMuEuH2bJRA4yB3TcT17JaAvFTSf/08fXMqfe2oZpy1/rE5tktbBNMDGXn/UPYghxPJ0z4jW/LJdWgEwhP/5H7x9y52KxGFRfWwMulI7b+8fsoOZWTVR46jbxfV3F2Uf7RmsB8r9cNDg+BI+7KpsV7PIanNAk20yKLSv3ylizfsgS3QgNjj3lYWIBSihH033o2Rzd4HIquxFHF1/MeNAslJ0iJgQOZIoCutas8uBJHySzdNl9Hplipp6gfYwTJKQKyg55cQz4njhxosZlz3aQ7Dm1qamJNQzIdsdpqDeAy/Gf35GeXsb92QUVgdR7L1WUWkmmWSYyUDDKhUeU5pk3zy27CdL1022ouUdfjwbND64hyK61s0vp8uNn2V5xXiR2i1AgMBAAE=';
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
const b64 = (b) => Buffer.from(b).toString('base64');
async function zu(o) {
  const pub = await crypto.subtle.importKey('spki', Buffer.from(PUB, 'base64'), { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
  const k = crypto.getRandomValues(new Uint8Array(32)), iv = crypto.getRandomValues(new Uint8Array(12)), a = await crypto.subtle.importKey('raw', k, 'AES-GCM', false, ['encrypt']);
  return JSON.stringify({ k: b64(await crypto.subtle.encrypt('RSA-OAEP', pub, k)), i: b64(iv), d: b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, a, Buffer.from(JSON.stringify(o)))) });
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
    if (sc.updated_at > alt) { ablegen(await zu(await alles(sc))); alt = sc.updated_at; sag('Neuer Stand abgelegt.'); }
    fehler = 0;
    if (sc.days.every((x) => st(x) === 'end')) { sag('Vorbereitung beendet, Endstand abgelegt.'); break; }
  } catch (e) {
    fehler++; sag('Fehler: ' + (e.status ? e.message : e.name));
    if (e.status === 401 || e.status === 403) { console.log('::error::Der API-Schlüssel wird nicht angenommen.'); process.exit(1); }
    if (fehler > 20) process.exit(1);
  }
  if (EINMAL || Date.now() + MIN > ENDE) break;
  // Neue Punkte sind etwa 5 Minuten nach dem letzten Stand fällig: ab 4 Minuten alle 15 Sekunden nachsehen
  await warte(fehler ? MIN * Math.min(1 + fehler, 5) : alt && Date.now() - Date.parse(alt) > 4 * MIN ? 15e3 : MIN);
}
