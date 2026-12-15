import json,re,glob,os,sys,datetime
# Two layouts: inside the repo (wiki-src/build.py, data in wiki-src/data) or in the working scratchpad.
HERE=os.path.dirname(os.path.abspath(__file__))
if os.path.isdir(HERE+'/data'):
    REPO=os.path.dirname(HERE); DATA=HERE+'/data'; TPL=HERE+'/wiki_template.html'; TOOLS=HERE
else:
    SP='/tmp/claude-0/s/623841300178/scratchpad'; REPO='/home/user/crowth'; DATA=SP+'/out'; TPL=SP+'/tools/wiki_template.html'; TOOLS=SP+'/tools'
OUT=sys.argv[1] if len(sys.argv)>1 else REPO+'/momentum-wiki.html'
crowth=open(REPO+'/crowth.html',encoding='utf-8').read()
fonts=[]
for m in re.finditer(r'@font-face\{[^}]*\}',crowth):
    r=m.group(0)
    if 'Montserrat' in r or re.search(r'font-family:Inter;[^}]*font-weight:(400|600);',r): fonts.append(r)
assert len(fonts)==3,len(fonts)
sw=re.search(r'--swirl-icon:url\((data:image/webp;base64,[A-Za-z0-9+/=]+)\)',crowth).group(1)
LABEL={'heroes.json':'Heroes','masters_pets.json':'Masters & pets','buildings.json':'Buildings','research.json':'Research & alliance tech',
 'items_gear.json':'Items & gear','events.json':'Events','packs_deals.json':'Deals & shops','oasis.json':'Oasis Island','systems.json':'Systems & troops',
 'kstk_guides.json':'Guides','kstk_items.json':'Items'}
GENERAL=[
 "**Scope:** by decision of the alliance this knowledge base has no packs, no calculators or tools, no gift codes and no news. Events and deals are separated by one rule: what sits in the in-game Deals menu (or under Deals in the kingshot.net calendar) is a deal, everything else is an event. Deals are not shops: currency shops (event shops and permanent shops) have their own section.",
 "**Orientation by the game's menus (screenshots 2026-12-15):** the bottom menu bar has Conquest, Heroes, Backpack, Shop, Alliance and World; Events and Deals are separate buttons on the right edge. Category order, the 'In the game' hints and the item groups (Backpack tabs Resources, Speedups, Bonuses, Gear, Other) follow that. Only the Resources tab of the Backpack was seen; items of the other tabs are assigned by type. Which shops sit inside the Shop menu was not seen.",
 "**Events, open points:** an entry called 'Grand Defe...' in a third-party timeline (screenshot 2026-12-15) could not be matched to any source and has no page. Hall of Honor belongs to the Swordland Summit League; Championship Prediction, Searing Path and Dragon's Caravan belong to Flamedragon Tyrant; Treasure Notes are the daily missions of Treasure Raiders (in-game calendar, 2026-12-15).",
 "**Deals, open points:** Imperial Consortium and Arcane Trove are filed under Deals because the official wiki and KingShot Toolkit describe them as deal events; this was not yet confirmed from the in-game Deals menu.",
]
entries=[];notes=list(GENERAL)
for f in sorted(glob.glob((sys.argv[2] if len(sys.argv)>2 else DATA)+'/*.json')):
    d=json.load(open(f,encoding='utf-8'))
    for e in d['entries']:
        e={k:v for k,v in e.items() if v not in (None,'',[],{})}
        entries.append(e)
    lab=LABEL.get(os.path.basename(f))
    if lab:
        for n in d.get('notes',[]): notes.append('**%s:** %s'%(lab,n if isinstance(n,str) else json.dumps(n,ensure_ascii=False)))
sys.path.insert(0,TOOLS)
from assemble import assemble
entries,rep=assemble(entries)
print('assemble:',{k:v for k,v in rep.items()})
SOURCES=[
 {'name':'Kingshot Wiki','url':'https://kingshotwiki.com','role':'Official wiki (Century Games): exact tables for research, buildings, items, events, heroes'},
 {'name':'kingshot.net','url':'https://kingshot.net','role':'Fan site: labelled database (buildings, research, heroes, pets, masters), event guides'},
 {'name':'Kingshot Toolbox','url':'https://kingshottoolbox.com','role':'Fan tools: item values, event shops, database'},
 {'name':'Kingshot Battle Master','url':'https://kingshotbattlemaster.com','role':'Fan site: strategy guides, buildings, gear'},
 {'name':'Kingshot Packs','url':'https://kingshotpacks.com','role':'Fan site: heroes, pets, masters, events, buildings'},
 {'name':'KingShot Toolkit','url':'https://ks-toolkit.com','role':'Fan site: game data used for cross-checks (heroes, buildings) and shop data'},
]
LINKED=[
 {'name':'Kingshot Handbook','url':'https://kingshothandbook.com'},
 {'name':'Kingshot Data','url':'https://kingshotdata.com'},
 {'name':'Kingshot Guides','url':'https://kingshotguides.com'},
 {'name':'In-depth hero gear guide (by GDKP), Kingshot Guides','url':'https://kingshotguides.com/guide/in-depth-hero-gear-guide-by-gdkp/'},
 {'name':'Kingshot Optimizer','url':'https://kingshotoptimizer.com'},
]
meta={'built':datetime.date.today().isoformat(),'sources':SOURCES,'linked':LINKED,'notes':notes}
data=json.dumps({'meta':meta,'entries':entries},ensure_ascii=False,separators=(',',':'))
data=data.replace('<','\\u003c').replace('\u2028','\\u2028').replace('\u2029','\\u2029')
t=open(TPL,encoding='utf-8').read()
t=t.replace('@@FONTS@@','\n'.join(fonts)).replace('@@SWIRL@@',sw).replace('@@DATA@@',data)
open(OUT,'w',encoding='utf-8').write(t)
print('built',OUT,len(entries),'entries',os.path.getsize(OUT)//1024,'KB')
