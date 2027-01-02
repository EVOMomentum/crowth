#!/usr/bin/env python3
"""Bear dashboard: add hunts from the StratForge connector to the published page (no player IDs).

  sf_update.py need  PAGE            which hunts to fetch, which are still missing
  sf_update.py apply PAGE OUTDIR     writes beartrap.html, hunts.json, members.json
  sf_update.py docs  OUTDIR H_ID M_ID  artifact dataset documents for the uploaded assets
  sf_update.py adopt PAGE DATA2      after a rebuild from a new export: keep hunts only StratForge had

The connector answers are read from the session transcript, so nothing is typed by hand."""
import base64, datetime as dt, glob, hashlib, json, os, re, sys

A, B = 'window.__DATA__=', ';window.__PARAMS__='
UTC = dt.timezone.utc
BAD = re.compile('[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff\x00-\x08\x0b-\x1f\x7f-\x9f]')


# names StratForge still shows on old hunts -> the name the page uses
ALIAS = {'JingleBelle': 'Lady Nana', 'Mogit': 'GotMo', 'Sir TrojanHombre': 'TrojanHombre'}


def clean(n):
    n = re.sub(r'\s+', ' ', BAD.sub('', (n or '').replace('\xa0', ' '))).strip() or '?'
    return ALIAS.get(n, n)


def when(s):
    return dt.datetime.fromisoformat(s.replace('Z', '+00:00'))


def hid_of(start, trap):
    return 'EVO-%s-T%d' % (start[:10].replace('-', ''), trap)


EVO = '/alliances/45600388/'   # StratForge id of the alliance


def walk(o):
    if isinstance(o, str):
        if o.startswith('{') and ('"hunt_id"' in o or '"rallies_on_record"' in o):
            try:
                yield json.loads(o)
            except ValueError:
                pass
    elif isinstance(o, dict):
        for v in o.values():
            yield from walk(v)
    elif isinstance(o, list):
        for v in o:
            yield from walk(v)


def sources(hours=3):
    """(history {hid: hunt}, rallies {hid: (hunt, {name: member})}) from answers of the last hours"""
    limit = dt.datetime.now(UTC) - dt.timedelta(hours=hours)
    found = []
    for f in glob.glob(os.path.expanduser('~/.claude/projects/*/*.jsonl')):
        for line in open(f, encoding='utf-8', errors='replace'):
            if 'hunt_id' not in line and 'rallies_on_record' not in line:
                continue
            try:
                o = json.loads(line)
            except ValueError:
                continue
            for a in walk(o):
                # only answers about EVO: the account's main character can be in another alliance for a while
                if isinstance(a, dict) and a.get('answered_at') and when(a['answered_at']) >= limit \
                        and any(EVO in x for x in a.get('links') or []):
                    found.append(a)
    hist, ral = {}, {}
    for a in sorted(found, key=lambda x: x['answered_at']):
        if isinstance(a.get('hunts'), list):
            for h in a['hunts']:
                if 'hunt_id' in h:
                    hist[hid_of(h['started_at'], h['trap'])] = h
        h = a.get('hunt')
        if isinstance(h, dict) and 'rallies_on_record' in h:
            hid = hid_of(h['started_at'], h['trap'])
            prev = ral.get(hid)
            same = prev and when(a['answered_at']) - prev[2] < dt.timedelta(minutes=10)
            m = prev[1] if same else {}
            m.update({x['name']: x for x in a['members']})
            ral[hid] = (h, m, when(a['answered_at']))
    return hist, ral


def page(path):
    s = open(path, encoding='utf-8').read()
    i = s.index(A) + len(A)
    j = s.index(B, i)
    return s, i, j, json.loads(s[i:j])


def plan(data, hist, now=None):
    now = now or dt.datetime.now(UTC)
    have = {h['hid']: h for h in data['hunts']}
    fetch, missing, gone = [], [], []
    order = sorted(hist.values(), key=lambda h: h['started_at'], reverse=True)
    for n, h in enumerate(order, 1):
        hid, old = hid_of(h['started_at'], h['trap']), have.get(hid_of(h['started_at'], h['trap']))
        if not h.get('finished'):
            missing.append(hid)
            continue
        young = now - when(h['started_at']) < dt.timedelta(hours=24)
        stale = old and old.get('src') == 'sf' and (old['total'] != h['total_damage'] or old['fought'] != h['participants']
                                                    or (young and not old.get('sfRallies')))
        if (old is None and (not data['hunts'] or h['started_at'] > min(x['start'] for x in data['hunts']))) or stale:
            fetch.append({'hunt': n, 'hid': hid})
    # a hunt per trap every 48 hours: one that should be over and is not there yet is still missing
    for trap in (1, 2):
        starts = [when(h['start']) for h in data['hunts'] if h['trap'] == trap]
        starts += [when(h['started_at']) for h in hist.values() if h['trap'] == trap]
        if not starts:
            continue
        t = max(starts) + dt.timedelta(hours=48)
        while t + dt.timedelta(minutes=35) <= now:
            hid = hid_of(t.strftime('%Y-%m-%d'), trap)
            (missing if now - t < dt.timedelta(hours=24) else gone).append(hid)
            t += dt.timedelta(hours=48)
    return fetch, sorted(set(missing)), sorted(set(gone))


def add(data, h, members, total):
    """adds or replaces one hunt that has totals only; returns notes worth reporting"""
    hid = hid_of(h['started_at'], h['trap'])
    data['hunts'] = [x for x in data['hunts'] if x['hid'] != hid]
    data['members'] = [x for x in data['members'] if x['hid'] != hid]
    pk = {}
    for m in sorted(data['members'], key=lambda m: m['hid'][4:12]):
        pk[clean(m['player'])] = m['pk']
    top = max([int(m['pk'][1:]) for m in data['members']] + [0])
    notes = []
    num = lambda v: v if isinstance(v, int) else None
    dmg = [num(m.get('damage')) for m in members]
    for m in sorted(members, key=lambda m: -(num(m.get('damage')) or 0)):
        name, d = clean(m['name']), num(m.get('damage'))
        if name not in pk:
            top += 1
            pk[name] = 'p%02d' % top
            notes.append('neuer Name: ' + name)
        if not d:
            notes.append('ohne Schaden: ' + name)
        data['members'].append(dict(
            mid='%s-%s' % (hid, pk[name]), hid=hid, pk=pk[name], player=name,
            rank=None if d is None else 1 + sum(1 for o in dmg if o is not None and o > d), damage=d,
            share=None if d is None else d * 10000 // total / 100,
            led=num(m.get('rallies_led')), joined=num(m.get('rallies_joined')),
            lead=None, leadN=None, join=None, joinN=None))
    first = data['hunts'][-1]
    data['hunts'].append(dict(hid=hid, alliance=first['alliance'], name=first['name'],
                              start=h['started_at'][:19] + '.000Z', date=h['started_at'][:10], time=h['started_at'][11:16],
                              trap=h['trap'], total=total, fought=h['participants'], rallies=0, detail=False,
                              src='sf', sfRallies=h['rallies_on_record']))
    data['hunts'].sort(key=lambda x: x['start'])
    other = {m['pk'] for m in data['members'] if m['hid'] == hid_of(h['started_at'], 3 - h['trap'])}
    both = [m['player'] for m in data['members'] if m['hid'] == hid and m['pk'] in other]
    if both:
        notes.append('am selben Tag in beiden Fallen: ' + ', '.join(both))
    return notes


def pack(data):
    t = json.dumps(data, ensure_ascii=False, separators=(',', ':'))
    return re.sub(r'(?i)</script', lambda m: '<\\/' + m[0][2:], t).replace('<!--', '<\\!--')


def csp_hash(code):
    return "'sha256-" + base64.b64encode(hashlib.sha256(code.encode('utf-8')).digest()).decode() + "'"


def write_page(s, i, j, data, out):
    a = s.rindex('<script>', 0, i) + 8
    b = s.index('</script>', i)
    old = csp_hash(s[a:b])
    assert s.count(old) == 1, 'CSP hash of the data script not found'
    code = s[a:i] + pack(data) + s[j:b]
    open(out, 'w', encoding='utf-8').write((s[:a] + code + s[b:]).replace(old, csp_hash(code)))


def cmd_need(path):
    hist, _ = sources()
    if not hist:
        sys.exit('keine StratForge-Liste gefunden: zuerst get_bear_hunt_history aufrufen')
    data = page(path)[3]
    fetch, missing, gone = plan(data, hist)
    print(json.dumps({'holen': fetch, 'fehlt_noch': missing, 'ausgefallen': gone,
                      'neueste_auf_der_seite': max(h['start'] for h in data['hunts'])}, ensure_ascii=False))


def cmd_apply(path, out):
    hist, ral = sources()
    s, i, j, data = page(path)
    fetch, missing, _ = plan(data, hist)
    done, notes = [], {}
    for f in fetch:
        hid = f['hid']
        if hid not in ral:
            continue
        h, members, _t = ral[hid]
        total = hist[hid]['total_damage']
        if len(members) != h['participants'] or h['participants'] != hist[hid]['participants']:
            sys.exit('%s: %d Spieler gelesen, %d erwartet (weitere Seite holen?)' % (hid, len(members), h['participants']))
        got = sum(m['damage'] for m in members.values() if isinstance(m.get('damage'), int))
        if h['total_damage'] != total or got > total * 1.001:
            sys.exit(hid + ': Summen passen nicht, nichts geschrieben')
        notes[hid] = add(data, h, list(members.values()), total)
        done.append(hid)
    if done:
        os.makedirs(out, exist_ok=True)
        write_page(s, i, j, data, os.path.join(out, 'beartrap.html'))
        for k in ('hunts', 'members'):
            open(os.path.join(out, k + '.json'), 'w', encoding='utf-8').write(json.dumps(data[k], ensure_ascii=False, separators=(',', ':')))
    print(json.dumps({'neu': done, 'auffaellig': notes, 'nicht_geholt': [f['hid'] for f in fetch if f['hid'] not in done],
                      'fehlt_noch': missing}, ensure_ascii=False))


def cmd_docs(out, h_id, m_id):
    now = dt.datetime.now(UTC).strftime('%Y-%m-%dT%H:%M:%SZ')
    for name, title, text, blob in (('hunts', 'Bear Hunts', 'Ein Eintrag pro Hunt: Datum, Trap und Gesamt-Damage.', h_id),
                                    ('members', 'Spieler pro Hunt', 'Ein Eintrag pro Spieler und Hunt: Damage, Platz, Lead und Join.', m_id)):
        doc = {'title': title, 'description': text, 'fixed': True,
               'source': {'kind': 'file', 'format': 'json', 'name': name + '.json', 'url': '/_blob/' + blob},
               'updated': {'at': now, 'by': 'Claude'}}
        json.dump(doc, open(os.path.join(out, 'd-%s.json' % name), 'w', encoding='utf-8'), ensure_ascii=False)
    print('geschrieben')


def cmd_adopt(path, data2):
    web = page(path)[3]
    data = {k: json.load(open(os.path.join(data2, k + '.json'), encoding='utf-8')) for k in ('hunts', 'members')}
    have = {h['hid'] for h in data['hunts']}
    taken = []
    for h in web['hunts']:
        if h.get('src') == 'sf' and h['hid'] not in have:
            rows = [{'name': m['player'], 'damage': m['damage'], 'rallies_led': m['led'], 'rallies_joined': m['joined']}
                    for m in web['members'] if m['hid'] == h['hid']]
            add(data, {'started_at': h['start'], 'trap': h['trap'], 'participants': h['fought'], 'rallies_on_record': h.get('sfRallies', 0)}, rows, h['total'])
            taken.append(h['hid'])
    for k in data:
        open(os.path.join(data2, k + '.json'), 'w', encoding='utf-8').write(json.dumps(data[k], ensure_ascii=False, separators=(',', ':')))
    print('uebernommen', taken)


if __name__ == '__main__':
    {'need': cmd_need, 'apply': cmd_apply, 'docs': cmd_docs, 'adopt': cmd_adopt}[sys.argv[1]](*sys.argv[2:])
