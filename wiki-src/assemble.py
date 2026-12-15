"""Final assembly rules applied at build time (decisions of the user, 2026-12-15):
 - no Packs, no calculators/tools, no gift codes, no news
 - clear split Events / Deals: whatever sits in the in-game Deals menu (or under Deals on kingshot.net) is a deal
"""
import re, json
DROP = ('packs', 'tools', 'codes', 'news')
MOVE = {  # events that are deals
    'events-hall-of-heroes': ('deals-hall-of-heroes', 21,
        "Classified as a **deal**: Hall of Heroes sits in the in-game Deals menu (screenshot 2026-12-15, shop paid with Marks of Valor). Shop prices: [[deals-hall-of-heroes-shop|Hall of Heroes shop]]."),
    'events-imperial-consortium': ('deals-imperial-consortium', 22,
        "Classified as a **deal**: the official wiki calls it a deal-based event and KingShot Toolkit a deal event (a ladder of paid steps). Not yet seen with a label in the in-game Deals menu."),
    'events-arcane-trove': ('deals-arcane-trove', 23,
        "Classified as a **deal**: the official wiki calls it a deal-based event and KingShot Toolkit a deal event (one pack per day). Not yet seen with a label in the in-game Deals menu."),
}
ALIAS = {'heroes-jaeger': 'heroes-jaegar', 'events-champagne-fair': 'deals-champagne-fair',
         'deals-swordland-showdown-shop': 'deals-swordland-shop', 'events-dragons-caravan': 'deals-dragons-caravan-shop',
         'events-blizzard-brawl': 'deals-blizzard-brawl-shop'}
ALIAS.update({k: v[0] for k, v in MOVE.items()})
LINK = re.compile(r'\[\[([a-z0-9-]+)(?:\|([^\]]*))?\]\]')

def _map(x, fn):
    if isinstance(x, str): return fn(x)
    if isinstance(x, list): return [_map(i, fn) for i in x]
    if isinstance(x, dict): return {k: _map(v, fn) for k, v in x.items()}
    return x

def assemble(entries):
    rep = {}
    n0 = len(entries)
    entries = [e for e in entries if e.get('cat') not in DROP]
    rep['dropped'] = n0 - len(entries)
    # move deal-type events into deals
    for e in entries:
        if e['id'] in MOVE:
            nid, srt, note = MOVE[e['id']]
            e['id'] = nid; e['cat'] = 'deals'; e['grp'] = 'Deal programs'; e['sort'] = srt
            e['tags'] = ['Deal'] + [t for t in e.get('tags', [])[1:] if t not in ('solo', 'deal-based')]
            e['facts'] = [f for f in e.get('facts', []) if f[0] != 'Type'] + [['Kind', 'Deal (not an event)']]
            e['blocks'] = [{'t': 'note', 'kind': 'info', 'x': note}] + e.get('blocks', [])
    ids = {e['id'] for e in entries}
    names = {e['id']: e['name'] for e in entries}
    dead = {}
    def fix(s):
        def r(m):
            i, lab = m.group(1), m.group(2)
            i = ALIAS.get(i, i)
            if i == 'self': return lab or ''
            if i in ids: return '[[%s|%s]]' % (i, lab) if lab else '[[%s]]' % i
            if not i.startswith(tuple(d + '-' for d in DROP)): dead[i] = dead.get(i, 0) + 1
            return lab if lab else i.split('-', 1)[1].replace('-', ' ').title()
        return LINK.sub(r, s)
    out = []
    for e in entries:
        rel = e.pop('rel', [])
        e = _map(e, fix)
        rel = [ALIAS.get(r, r) for r in rel]
        rel = [r for i, r in enumerate(rel) if r in ids and r != e['id'] and r not in rel[:i]]
        if rel: e['rel'] = rel
        # tags
        t = e.get('tags') or []
        if e['cat'] == 'events' and t:
            if t[0] == 'Deal-like?': t[0] = 'Optional purchase'
            elif t[0] == 'Unclassified': t[0] = 'Other'
        if e.get('grp') == 'Solo events: seasonal, draw & deal-like': e['grp'] = 'Solo events: seasonal & draw'
        out.append(e)
    by = {e['id']: e for e in out}
    # events overview: remove the moved rows, relabel, rewrite the two notes
    o = by.get('events-overview')
    if o:
        nb = []
        for b in o['blocks']:
            if b['t'] == 'table':
                b['rows'] = [r for r in b['rows'] if not any(('[[%s' % v[0]) in json.dumps(r) for v in MOVE.values())]
                b['rows'] = [['Optional purchase' if c == 'Deal-like?' else 'Other' if c == 'Unclassified' else c for c in r] for r in b['rows']]
            if b['t'] == 'note' and 'are not events' in b['x']:
                b = {'t': 'note', 'kind': 'info', 'x': "**Deals are not events.** Everything in the in-game Deals menu (Hero Rally, Hero Ascension Fund, Frontier Encounter, Hall of Heroes, the card tab), the offers kingshot.net lists under Deals (Wavebound / Windward Voyage, Champagne Fair, Treasure Cove), the Weekly Deal, Imperial Consortium and Arcane Trove are described under [[deals-overview|Deals]]."}
            elif b['t'] == 'note' and 'Deal-like?' in b['x']:
                b = {'t': 'note', 'kind': 'info', 'x': "Events tagged **Optional purchase** (Mystic Divination, Treasure Raiders, Buccaneer Bounty, Roulette Hero, Truegold Refinement) have draws, spend milestones or a shop but are gameplay events. Hero Roulette and Treasure Raiders are confirmed in the in-game Events menu (2026-12-15); the others are classified by their mechanics."}
            nb.append(b)
        o['blocks'] = nb
    d = by.get('deals-overview')
    if d:
        nb = []; skip = False
        for b in d['blocks']:
            if b['t'] == 'h' and b['x'] == 'Unconfirmed deal-like events':
                nb.append({'t': 'h', 'x': 'Events with optional purchases (not deals)'})
                nb.append({'t': 'ul', 'x': ['[[events-roulette-hero]] and [[events-treasure-raiders]]: confirmed in the in-game Events menu (2026-12-15)', '[[events-mystic-divination]], [[events-buccaneer-bounty]] and [[events-truegold-refinement]]: classified as events by their mechanics']})
                skip = True; continue
            if skip and b['t'] in ('ul',): continue
            if skip and b['t'] == 'note' and 'still pending' in b['x']: skip = False; continue
            if b['t'] == 'table' and b.get('title') == 'Deal programmes':
                b['rows'] += [['[[deals-hall-of-heroes|Hall of Heroes]]', 'Shop deal paid with Marks of Valor', '3 days; 1 free mark per edition, up to 99 more at 150 gems each'],
                              ['[[deals-imperial-consortium|Imperial Consortium]]', 'Pack ladder', '2 days; ten paid steps that unlock free tiers'],
                              ['[[deals-arcane-trove|Arcane Trove]]', 'Daily pack chain', '5 days; one pack per day, Grand Prize after all five']]
            nb.append(b)
        d['blocks'] = nb
        d['facts'] = [['Deal programmes', 11] if f[0] == 'Deal programmes' else f for f in d.get('facts', [])]
    # last references to dropped sections (packs, calculators, gift codes)
    REPL = [(' Pack and shop values belong to the deals/packs sections.', ' Shop values are under Deals.'),
            ('Pack and shop values belong to the deals/packs sections', 'Shop values are under Deals'),
            ('offers are covered by the deals and packs sections', 'offers are covered by the Deals section'),
            (' Its guides pair with its calculators (Overview). Pack-buying and shop guides are covered in the packs and deals categories.', ' Shop and deal guides are covered under Deals.'),
            ('Pack and shop value lives in the packs and deals sections.', 'Shop value lives in the Deals section.')]
    DROPTXT = re.compile(r'^Calculator:|Monte Carlo optimizer|Use the calculators and trackers|Redeem gift codes|directory of calculators')
    def clean_txt(x):
        for a, b in REPL: x = x.replace(a, b)
        return x
    for e in out:
        nb = []
        for b in e.get('blocks', []):
            b = _map(b, clean_txt)
            if b['t'] in ('p', 'note') and DROPTXT.search(b['x']): continue
            if b['t'] in ('ul', 'ol'):
                b['x'] = [i for i in b['x'] if not DROPTXT.search(i)]
                if not b['x']: continue
            if b['t'] == 'table':
                b['rows'] = [r for r in b['rows'] if not any(isinstance(c, str) and DROPTXT.search(c) for c in r)]
            nb.append(b)
        e['blocks'] = nb
    rep['dead_links'] = dead
    rep['dup'] = [i for i in ids if sum(1 for e in out if e['id'] == i) > 1]
    return out, rep
