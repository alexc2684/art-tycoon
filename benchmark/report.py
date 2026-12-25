"""Build a portable report from captured model responses. No network access."""
from pathlib import Path
import json, statistics, csv, math, base64, collections, re
from bench import PEOPLE,CAT,CASES,DATA,ROOT
OUTPUT=ROOT/'report'
OUTPUT.mkdir(exist_ok=True)
def read(path):return json.loads(path.read_text())
def safe_json(data):return json.dumps(data,separators=(',',':'),ensure_ascii=False).replace('<','\\u003c')
def family(row):
    if row.get('architecture')=='variation':return 'variation'
    if row['case'].startswith('buyer'):return 'validation' if row.get('architecture')=='guided' else 'roster'
    return row.get('architecture','profile')
def public(row):
    j=row['judgment'];ed=j['editor']
    return dict(model=row['model'],version=family(row),case=row['case'],person=row['person'],attempt=row['attempt'],variant=row.get('variant'),
        accepted=j['accepted'],realism=j['realism_gate'],generous=j['realism']['score'],skill=j['skill']['score'],strict=ed['yes'],
        money=j.get('moneyOK',True),flag=j['behavior']['flag'],states=j['behavior']['states'],note=j['behavior']['note'],
        turns=[{k:v for k,v in t.items() if k not in ['logs']} for t in row['turns']],
        explanation={'realism':j['realism']['votes'],'skill':j['skill']['votes'],'editor':j['editor']})
def summarize(data):
    groups=collections.defaultdict(list)
    for r in data:groups[(r['version'],r['model'])].append(r)
    summary=[]
    for (version,model),rows in groups.items():
        first=[r for r in rows if r['attempt']==1]
        if not first:continue
        lag=sorted(t['seconds'] for r in first for t in r['turns'])
        avg=lambda k:round(statistics.mean(r[k]for r in first),5)
        after={r['case'] for r in rows if r['accepted']}
        summary.append(dict(version=version,model=model,n=len(first),first=sum(r['accepted']for r in first),after=len(after),
          real=avg('realism'),skill=avg('skill'),loose=avg('generous'),p50=round(statistics.median(lag),3),
          p95=lag[math.ceil(.95*len(lag))-1],money=sum(not r['money'] for r in first),
          voice=sum(r['realism']>=.8 for r in first),retries=len(rows)-len(first)))
    return sorted(summary,key=lambda row:(row['version'],-row['first'],-row['real'],row['p50']))
def build():
    raw=[read(p)for p in sorted(DATA.glob('*/*.json'))]
    data=[public(r) for r in raw if 'editor'in r.get('judgment',{})]
    missing=[(r['model'],r['case'],r['attempt'],r.get('error','unrated')) for r in raw if 'editor'not in r.get('judgment',{})]
    print('Unscored',missing[:12])
    expired={(r['version'],r['model'],r['case']) for r in data if not r['accepted'] and r['attempt']==1}
    attempted={(r['version'],r['model'],r['case']) for r in data if r['attempt']==2}
    print('Pending retries',len(expired-attempted),list(expired-attempted)[:5])
    stats=summarize(data)
    def writecsv(name,rows):
        with (OUTPUT/name).open('w',newline='',encoding='utf-8')as f:
            w=csv.DictWriter(f,fieldnames=list(rows[0]),lineterminator="\n");w.writeheader();w.writerows(rows)
    writecsv('scores.csv',stats)
    writecsv('conversations.csv',[{k:v for k,v in r.items() if k not in ('explanation','turns')}|{'median_seconds':statistics.median(t['seconds'] for t in r['turns'])}for r in data])
    minds=read(ROOT/'minds.json')
    people=[p|minds[str(p['id'])] for p in PEOPLE]
    (OUTPUT/'buyers.json').write_text(json.dumps(people,ensure_ascii=False,indent=2)+'\n')
    controls=[dict(name=x['name'],expected=x['expected'],score=x['judgment']['realism_gate'],accepted=x['judgment']['accepted'])for x in read(DATA/'controls.json')]
    support=read(ROOT/'supporting-cast.json') if (ROOT/'supporting-cast.json').exists() else []
    voices=read(DATA/'voices.json')
    assert len(voices)==216 and all('error' not in v for v in voices)
    writecsv('voice-check.csv',voices)
    package=dict(voices=voices,support=support,data=data,stats=stats,people=people,controls=controls,tastes=CAT['tastes'],missing=missing,inventory=read(DATA/'inventory.json'))
    html=(ROOT/'report-template.html').read_text().replace('__DATA__',safe_json(package))
    for font in ['fraunces','dm-sans']:
        html=html.replace('__'+font+'__',base64.b64encode((ROOT.parent/'Content/Gallery/art'/(font+'.woff2')).read_bytes()).decode())
        html+='\n<!-- '+(ROOT.parent/'Content/Gallery/art'/(font+'-LICENSE.txt')).read_text().replace('--','—')+' -->'
    if re.search(r'sk-(?:proj-)?[a-zA-Z0-9_-]{36,}',html):raise ValueError('unexpected credential pattern')
    (OUTPUT/'Dialogue benchmark.html').write_text(html)
    for v in ['profile','mind','guided','roster','validation']:
        rows=[r for r in stats if r['version']==v]
        if not rows:continue
        print(v,len(rows),sum(r['first'] for r in rows),sum(r['after'] for r in rows),sum(r['n'] for r in rows),
              'retries',sum(r['retries']for r in rows))
        if v in ('mind','guided'):
            for r in rows:print(r['model'],r['first'],r['after'],round(r['real'],3),round(r['skill'],3),r['p50'],r['money'])
    print('Scored',len(data),'conversations;',sum(1 if r['version']=='variation' else len(r['turns']) for r in data),'replies')
    assert len(expired-attempted)==0
    assert len(missing)==1 and missing[0][0].startswith('ollama/muse-glimmer')
    assert all(len([r for r in data if r['version']==ver and r['attempt']==1])==n for ver,n in [('profile',222),('mind',48),('guided',48),('validation',108),('roster',108),('variation',27)])
    return package
if __name__=='__main__':build()
