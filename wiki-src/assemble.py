"""Final assembly rules applied at build time (decisions of the user, 2026-12-15):
 - no Packs, no calculators/tools, no gift codes, no news
 - clear split Events / Deals: whatever sits in the in-game Deals menu (or under Deals on kingshot.net) is a deal
 - deals are not shops: currency shops get their own category `shops`
"""
import re, json
DROP = ('packs', 'tools', 'codes', 'news')
MOVE = {  # events that are deals
    'events-hall-of-heroes': ('deals-hall-of-heroes', 21,
        "Classified as a **deal**: Hall of Heroes sits in the in-game Deals menu (screenshot 2026-12-15, paid with Marks of Valor). Its price list is filed under Shops: [[deals-hall-of-heroes-shop|Hall of Heroes shop]]."),
    'events-imperial-consortium': ('deals-imperial-consortium', 22,
        "Classified as a **deal**: the official wiki calls it a deal-based event and KingShot Toolkit a deal event (a ladder of paid steps). Not yet seen with a label in the in-game Deals menu."),
    'events-arcane-trove': ('deals-arcane-trove', 23,
        "Classified as a **deal**: the official wiki calls it a deal-based event and KingShot Toolkit a deal event (one pack per day). Not yet seen with a label in the in-game Deals menu."),
}
ALIAS = {'heroes-jaeger': 'heroes-jaegar', 'events-champagne-fair': 'deals-champagne-fair',
         'deals-swordland-showdown-shop': 'deals-swordland-shop', 'events-dragons-caravan': 'deals-dragons-caravan-shop',
         'events-blizzard-brawl': 'deals-blizzard-brawl-shop'}
ALIAS.update({k: v[0] for k, v in MOVE.items()})
SHOP_GRPS = ('Event shops', 'Regular shops')
RENAME = {'deals-best-shop-deals': ('shops-best-lines', 'shops', 'Comparison'),
          'deals-custom-choice-chests': ('items-custom-choice-chests', 'items', 'Chests: Custom and Choice')}
SHOP_OPEN_EVENT = "A shop, not a deal: you exchange the event's currency for items at fixed prices; price and limit per line are what matter."
SHOP_OPEN_REGULAR = "A permanent shop, neither an event nor a deal: you spend a currency earned elsewhere at fixed prices; what matters is price, limit and reset."
# items follow the in-game Backpack tabs (screenshot 2026-12-15: Resources, Speedups, Bonuses, Gear, Other)
BP = ['Backpack: Resources', 'Backpack: Speedups', 'Backpack: Bonuses', 'Backpack: Gear', 'Backpack: Other',
      'Cosmetics (not in the Backpack)']
BP_OF = {'Basic Resources': 0, 'Truegold': 0, 'Speedups': 1, 'Buffs & Shields': 2, 'Gear Materials': 3}
BP_ID = {'items-hero-xp': 0}
COSM = re.compile(r'skin|frame|nameplate|cosmetic', re.I)
BP_NOTE = ("Items are grouped like the tabs of the in-game Backpack: Resources, Speedups, Bonuses, Gear and Other (screenshot 2026-12-15). "
           "Only the Resources tab was seen: gems, two gold-coloured materials (read as Truegold and Truegold Dust), Hero XP, resource chests, bread, wood, stone and iron. "
           "Items of the other tabs are assigned by their type and may sit in a different tab in the game. Cosmetics are not Backpack items.")
GRP_ORDER = {'systems': ['Overview', 'Economy & progression', 'Heroes, masters & pets', 'Combat & world', 'Alliance & kingdom', 'Mystic Trial'],
             'oasis': ['Overview', 'Island basics', 'Fountain and Reservoir', 'Clearing', 'Decorations', 'Bonuses', 'Wonders', 'Island events']}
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
    # deals are not shops: shops become their own category
    alias = dict(ALIAS)
    for e in entries:
        if e.get('cat') == 'deals' and e.get('grp') in SHOP_GRPS:
            nid = 'shops-' + re.sub(r'-shop$', '', e['id'][len('deals-'):])
            alias[e['id']] = nid; e['id'] = nid; e['cat'] = 'shops'
            e['tags'] = [t for t in e.get('tags', []) if t not in ('Deal', 'Shop')]
            b0 = e['blocks'][0] if e.get('blocks') else None
            if b0 and b0['t'] == 'p' and b0['x'].startswith('This is a shop (deals side)'):
                m = re.search(r'\[\[(events-[a-z0-9-]+)\]\]', b0['x'])
                b0['x'] = SHOP_OPEN_EVENT + (' The event that earns the currency: [[%s]].' % m.group(1) if m else '')
                if nid == 'shops-hall-of-heroes': b0['x'] = b0['x'].replace("the event's currency", 'Marks of Valor')
            elif b0 and b0['t'] == 'p' and b0['x'].startswith('This is a permanent shop, not an event'):
                b0['x'] = SHOP_OPEN_REGULAR
        elif e['id'] in RENAME:
            nid, cat, grp = RENAME[e['id']]
            alias[e['id']] = nid; e['id'] = nid; e['cat'] = cat; e['grp'] = grp
            e['tags'] = [t for t in e.get('tags', []) if t != 'Deal'] or ['Choice chest']
            if e.get('blocks') and e['blocks'][0]['t'] == 'p' and re.match(r'(This is a deals-side comparison: |Choice chests are a deal-side item)', e['blocks'][0]['x']):
                x = e['blocks'][0]['x']
                if x.startswith('This is a deals-side comparison: '):
                    x = x[len('This is a deals-side comparison: '):]; e['blocks'][0]['x'] = x[0].upper() + x[1:]
                else: e['blocks'] = e['blocks'][1:]
    # items: group by Backpack tab, keep the former group as first tag
    order = []
    for e in entries:
        if e.get('cat') == 'items' and e.get('grp') and e['grp'] != 'Overview' and e['grp'] not in order: order.append(e['grp'])
    for e in entries:
        if e.get('cat') != 'items' or e.get('grp') in (None, 'Overview'): continue
        g = e['grp']
        tab = BP_ID.get(e['id'], BP_OF.get(g, 5 if COSM.search(g) else 4))
        if not any(t.lower() == g.lower() for t in e.get('tags', [])): e['tags'] = [g] + e.get('tags', [])
        e['sort'] = (tab + 1) * 100000 + order.index(g) * 1000 + (e.get('sort') or 0) % 1000
        e['grp'] = BP[tab]
    # fixed group order where the files give equal sort values
    for e in entries:
        go = GRP_ORDER.get(e.get('cat'))
        if go and e.get('grp') in go: e['sort'] = go.index(e['grp']) * 1000 + (e.get('sort') or 0) % 1000
    def res(i):
        seen = set()
        while i in alias and i not in seen: seen.add(i); i = alias[i]
        return i
    ids = {e['id'] for e in entries} | {'shops-overview'}
    names = {e['id']: e['name'] for e in entries}
    dead = {}
    def fix(s):
        def r(m):
            i, lab = m.group(1), m.group(2)
            if i not in ids: i = res(i)
            if i == 'self': return lab or ''
            if i in ids: return '[[%s|%s]]' % (i, lab) if lab else '[[%s]]' % i
            if not i.startswith(tuple(d + '-' for d in DROP)): dead[i] = dead.get(i, 0) + 1
            return lab if lab else i.split('-', 1)[1].replace('-', ' ').title()
        return LINK.sub(r, s)
    out = []
    for e in entries:
        rel = e.pop('rel', [])
        e = _map(e, fix)
        rel = [r if r in ids else res(r) for r in rel]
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
    io = by.get('items-overview')
    if io: io['blocks'] = [{'t': 'note', 'kind': 'info', 'x': BP_NOTE}] + io.get('blocks', [])
    for e in out:  # a shop must not name itself as its own event
        if e['cat'] == 'shops' and e.get('blocks') and e['blocks'][0]['t'] == 'p':
            e['blocks'][0]['x'] = e['blocks'][0]['x'].replace(' The event that earns the currency: [[%s]].' % e['id'], '')
    d = by.get('deals-overview')
    if d:
        nb = []; skip = False; shop_tables = []
        d['name'] = 'Deals overview: what counts as a deal'
        d['summary'] = 'Overview of deals (programmes of the in-game Deals menu): how they differ from events and from shops, with a table of every deal programme and its key figure.'
        d['facts'] = [f for f in d.get('facts', []) if f[0] not in ('Event shops', 'Regular shops')]
        d['rel'] = [r for r in ['events-overview', 'shops-overview', 'deals-value-analysis'] if r in ids]
        for b in d['blocks']:
            if b['t'] == 'p' and b['x'].startswith('Kingshot content falls into three kinds'):
                b = {'t': 'p', 'x': "Kingshot content is sorted into three kinds here. **Events** (see [[events-overview]]) are gameplay competitions and tasks where your activity earns points, rankings and rewards. **Deals** are the scheduled programmes of the in-game Deals menu, where what you pay or spend moves your progress. **Shops** (see [[shops-overview]]) are not deals: a shop only exchanges a currency you already earned for items at fixed prices. Single real-money bundles are not catalogued; their prices appear only where they show what a deal costs and returns. Value figures are our own derived arithmetic on toolbox and packs-site data, as of 2026-12-15; contents change with server age (see [[deals-value-analysis]])."}
            if b['t'] == 'ul' and any('Hall of Heroes deal, shop in the Deals menu' in i for i in b['x']):
                b['x'] = [("[[deals-hall-of-heroes]]: Hall of Heroes, a tab of the Deals menu paid with Mark of Valor (price list: [[shops-hall-of-heroes]])" if 'Hall of Heroes deal, shop in the Deals menu' in i
                           else "[[deals-imperial-consortium]] and [[deals-arcane-trove]]: further spend-driven programmes, called deal events by the official wiki and KingShot Toolkit" if 'their currency shops are listed below' in i else i) for i in b['x']]
            if b['t'] == 'table' and b.get('title') in ('Event currency shops (toolbox survey)', 'Regular shops'):
                shop_tables.append(b); continue
            if b['t'] == 'ul' and any('shops-best-lines' in i for i in b['x']):
                nb.append({'t': 'h', 'x': 'Shops are not deals'})
                nb.append({'t': 'p', 'x': "Currency shops, both event shops such as the Lucky Shop and permanent shops such as the Arena Shop, have their own section: [[shops-overview|Shops]]. A deal can still own a shop: the Hall of Heroes price list is [[shops-hall-of-heroes]], and Champagne Fair vouchers are spent in its own fair shop."})
                nb.append({'t': 'h', 'x': 'How value is measured'})
                nb.append({'t': 'ul', 'x': [i for i in b['x'] if 'deals-value-analysis' in i]})
                continue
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
        # generated shops overview (tables taken out of the deals overview)
        shops = [e for e in out if e['cat'] == 'shops']
        if shops:
            n_ev = sum(1 for e in shops if e.get('grp') == 'Event shops'); n_reg = sum(1 for e in shops if e.get('grp') == 'Regular shops')
            for t in shop_tables:
                if t.get('note'): t['note'] = t['note'].replace('Each shop belongs to an event described in the events section', 'Each shop belongs to an event (Hall of Heroes: to a deal)')
            blocks = [{'t': 'p', 'x': "A shop exchanges a currency you already hold for items at fixed prices, with a purchase limit per line. Shops are neither events nor deals: an event earns the currency through activity, a deal moves your progress through what you pay, and the shop is only the place where the currency is spent (see [[events-overview]] and [[deals-overview]])."},
                      {'t': 'ul', 'x': ["**Event shops** open together with their event (or deal) and take only that event's currency; leftover currency rules differ per shop.",
                                        "**Regular shops** are permanent and restock on a daily, weekly or seasonal reset.",
                                        "What to buy first: [[shops-best-lines]] lists the best-valued line of every surveyed shop; the method behind the gem values is in [[deals-value-analysis]]."]}]
            # shops written directly with cat shops (by other files) are appended to the matching table
            listed = json.dumps(shop_tables)
            for t, grp in zip(shop_tables, ('Event shops', 'Regular shops')):
                for e in sorted(shops, key=lambda e: (e.get('sort') or 0, e['id'])):
                    if e.get('grp') == grp and ('[[%s' % e['id']) not in listed:
                        f = dict((k, v) for k, v in e.get('facts', []))
                        n = next((len(b['rows']) for b in e.get('blocks', []) if b['t'] == 'table'), '')
                        t['rows'].append(['[[%s|%s]]' % (e['id'], e['name']), f.get('Currency', ''), n,
                                          f.get('Survey window', '') if grp == 'Event shops' else f.get('Type', f.get('Reset', 'permanent'))])
            blocks += shop_tables
            out.append({'id': 'shops-overview', 'cat': 'shops', 'name': 'Shops overview: event shops and permanent shops',
                        'summary': 'What a shop is (a fixed-price exchange for a currency you earned), how it differs from events and deals, and tables of every event shop and permanent shop with currency and number of lines.',
                        'tags': ['Overview'], 'grp': 'Overview', 'sort': 0,
                        'facts': [['Event shops', n_ev], ['Regular shops', n_reg], ['As of', '2026-12-15']],
                        'blocks': blocks,
                        'src': [x for x in d.get('src', []) if 'toolbox' in x['u'] or 'ks-toolkit' in x['u']],
                        'rel': [r for r in ['deals-overview', 'events-overview', 'shops-best-lines'] if r in ids]})
    # last references to dropped sections (packs, calculators, gift codes)
    REPL = [(' Pack and shop values belong to the deals/packs sections.', ' Shop values are under Shops.'),
            ('Pack and shop values belong to the deals/packs sections', 'Shop values are under Shops'),
            ('offers are covered by the deals and packs sections', 'offers are covered by the Deals section'),
            (' Its guides pair with its calculators (Overview). Pack-buying and shop guides are covered in the packs and deals categories.', ' Deal and shop guides are covered under Deals and Shops.'),
            ('Pack and shop value lives in the packs and deals sections.', 'Shop value lives in the Shops section.'),
            ('how the figures in the deal and pack entries are derived', 'how the figures in the deal and shop entries are derived'),
            ('Value analysis: how deals and packs are valued', 'Value analysis: how deals and shop lines are valued'),
            ('are listed in the shop pages of the deals section; the three post-purchase packs are covered under Hall of Heroes packs.', 'are listed in [[shops-hall-of-heroes]].'),
            (', while its packs do not (see the Hall of Heroes packs)', ''),
            ('Unclassified = unclear', 'Other = unclear'),
            ('; Deal-like? = Hall of Heroes, Imperial Consortium and Arcane Trove, which are handled with the deals', '; Hall of Heroes, Imperial Consortium and Arcane Trove are deals, not events'),
            (' Ladder contents and prices are not reproduced here: see Imperial Consortium packs.', ' Ladder contents and prices are not reproduced here.'),
            ('Events labelled Deal-like? are driven by purchases; the pack ladder is the whole event.', 'The ladder of paid steps is the whole programme, which is why it counts as a deal.'),
            (' Pack and prize quantities are covered in Arcane Trove packs.', ''),
            ('treats purchase-driven offers as deals/packs: [[deals-overview]]', 'treats purchase-driven offers as deals: [[deals-overview]]'),
            (' and Hall of Heroes (Sun-Tue).', '; the Hall of Heroes deal runs Sun-Tue ([[deals-hall-of-heroes]]).'),
            ('with links to the pack/shop sections', 'with links to the shops'),
            (', and use the Server Age Timeline for your kingdom number', ''),
            (' (update notice)', ''),
            ("KS Toolkit's planner takes your current passes, finds the cheapest paid order and uses only the shop passes needed; the in-game store shows", 'The in-game store shows'),
            (', so a planner has to take the current countdown separately from the five-minute interval.', ', so count the current countdown separately from the five-minute interval.'),
            ('**Deals and packs**: Daily Deals, Packs and the Deals menu are in [[deals-overview|Deals overview]].', '**Deals and shops**: the programmes of the Deals menu are in [[deals-overview|Deals overview]], shops in [[shops-overview|Shops overview]].'),
            ('This entry belongs to the deals side: it explains how the value of a purchase is measured, which is what separates a deal from an event, where activity earns the rewards.',
             'Value is the question behind every deal and every shop line: what does a purchase return for what it costs?')]
    DROPTXT = re.compile(r'^Calculator:|Monte Carlo optimizer|Use the calculators and trackers|Redeem gift codes|directory of calculators')
    SEE_PACKS = re.compile(r": see [A-Z][A-Za-z' ]{2,50} packs\.")
    def clean_txt(x):
        for a, b in REPL: x = x.replace(a, b)
        x = x.replace('Searcher Packs (extra pickaxes) are covered in Treasure Raiders packs.', 'Paid Searcher Packs give extra pickaxes.')
        return SEE_PACKS.sub('.', x)
    for e in out:
        e['name'] = clean_txt(e['name']); e['summary'] = clean_txt(e.get('summary', ''))
        if e.get('facts'): e['facts'] = _map(e['facts'], clean_txt)
        if e['id'] == 'deals-value-analysis':
            e['tags'] = [t for t in e.get('tags', []) if t != 'Deal']; e['grp'] = 'Method'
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
