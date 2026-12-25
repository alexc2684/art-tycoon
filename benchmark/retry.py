"""One independent regeneration per rejected transcript. No cherry-picking."""
import argparse, json, concurrent.futures as cf, time
import bench as b,editor
def retry(path):
    r=json.loads(path.read_text())
    if not r['complete']:return
    if 'editor' not in r.get('judgment',{}):
        editor.grade(path);r=json.loads(path.read_text())
    if 'editor' not in r.get('judgment',{}) or r['judgment']['accepted']:return
    if r.get('architecture')=='mind':
        from trial import play
        play(r['model'],r['case'],2)
        second=path.with_name(path.name.replace('-1.json','-2.json'))
    else:
        b.play(r['model'],r['case'],2)
        second=b.outfile(r['model'],r['case'],2)
    editor.grade(second)
def batch(mind=False):
    paths=[p for p in b.DATA.glob('*/*-1.json') if p.parent.name!="variation" and not p.parent.name.startswith('guided-') and (p.parent.name.startswith('mind-'))==mind]
    # Schedule the slowest models first. Local calls must share one device.
    paths.sort(key=lambda p:('-pro' not in p.parent.name,p.parent.name))
    local=[p for p in paths if 'ollama_' in p.parent.name and 'muse-glimmer' not in p.parent.name]
    with cf.ThreadPoolExecutor(10) as pool:
        remote=[pool.submit(retry,p) for p in paths if 'ollama_' not in p.parent.name]
        for p in local:retry(p)
        for f in remote:f.result()
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--mind',action='store_true')
    batch(p.parse_args().mind)
