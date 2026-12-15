import json,sys,re,glob
SP='/tmp/claude-0/s/623841300178/scratchpad'
CATS={'heroes','masters','pets','buildings','research','alliance-tech','items','events','packs','deals','gear','alliance','guides','codes','news','tools','oasis','troops','systems','shops'}
BT={'h','p','ul','ol','table','note'}
def check(files):
    ids={}; errs=[]; links=[]
    for f in files:
        d=json.load(open(f)); 
        for e in d['entries']:
            def bad(m): errs.append(f"{f.split('/')[-1]}:{e.get('id')}: {m}")
            for k in ('id','cat','name','summary'):
                if not isinstance(e.get(k),str) or not e.get(k).strip(): bad('missing '+k)
            if e.get('cat') not in CATS: bad('cat '+str(e.get('cat')))
            if not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*',e.get('id','')): bad('id format')
            if not str(e.get('id','')).startswith(str(e.get('cat'))+'-'): bad('id must start with cat-')
            if e.get('id') in ids: bad('duplicate id (also in %s)'%ids[e['id']])
            ids[e.get('id')]=f.split('/')[-1]
            if len(e.get('summary',''))>260: bad('summary >260 chars')
            for k in e.get('facts',[]):
                if not (isinstance(k,list) and len(k)==2 and all(isinstance(x,(str,int,float)) for x in k)): bad('fact format'); break
            for b in e.get('blocks',[]):
                t=b.get('t')
                if t not in BT: bad('block type '+str(t)); continue
                if t in('h','p','note') and not isinstance(b.get('x'),str): bad(t+' needs x str')
                if t in('ul','ol') and not (isinstance(b.get('x'),list) and all(isinstance(i,str) for i in b['x'])): bad(t+' needs x list[str]')
                if t=='table':
                    c=b.get('cols'); r=b.get('rows')
                    if not(isinstance(c,list) and isinstance(r,list)): bad('table cols/rows'); continue
                    for row in r:
                        if len(row)!=len(c): bad(f'table row width {len(row)}!={len(c)} in {b.get("title")}'); break
                for m in re.finditer(r'\[\[([a-z0-9-]+)(?:\|[^\]]*)?\]\]',json.dumps(b,ensure_ascii=False)): links.append((e['id'],m.group(1)))
            for r in e.get('rel',[]): links.append((e['id'],r))
            for s in e.get('src',[]):
                if not(isinstance(s,dict) and s.get('s') and str(s.get('u','')).startswith('http')): bad('src format'); break
    return ids,errs,links
if __name__=='__main__':
    files=sys.argv[1:] or sorted(glob.glob(SP+'/out/*.json'))
    ids,errs,links=check(files)
    print(len(ids),'entries;',len(errs),'schema errors')
    for e in errs[:40]: print('  ',e)
    broken=[(a,b) for a,b in links if b not in ids]
    print(len(links),'links;',len(broken),'dangling (ok while other categories are still missing)')
    for a,b in broken[:15]: print('   ',a,'->',b)
