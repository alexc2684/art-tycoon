"""Run a complete matched panel across the OpenAI account's text model families."""
import bench as b
import argparse,re,concurrent.futures as cf, json
def inventory():
    models=sorted(x['id'] for x in b.request(b.OPENAI,'models')['data'])
    def scope(m):
        if m.endswith('-healthcare'):return 'specialist text'
        if 'search-api' in m:return 'web-search'
        if not (m.startswith(('gpt-4','gpt-5','gpt-6')) or m=='chat-latest') or any(w in m for w in ['transcribe','tts','audio']):return 'non-dialogue endpoint'
        if re.search(r'-20\d\d-\d\d-\d\d$',m) and m!='gpt-4o-2024-11-20':return 'dated release (covered by family)'
        return 'panel'
    d={m:scope(m) for m in models}
    b.save(b.DATA/'inventory.json',d)
    return [m for m in d if d[m] in ('panel','specialist text')]
def run(m):
    for case in b.CASES:
        b.play(m,case)
        data=json.loads(b.outfile(m,case).read_text())
        if not data['complete'] and not data['turns'] and ('HTTP 4' in data.get('error','') or 'empty_output' in data.get('error','')):break
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--models',nargs='*');p.add_argument('--workers',type=int,default=8)
    opt=p.parse_args()
    models=opt.models or inventory()
    print('Panel:',len(models),models,flush=True)
    with cf.ThreadPoolExecutor(opt.workers) as pool:list(pool.map(run,sorted(models,key=lambda m:('-pro' not in m,'astra' not in m,m))))
