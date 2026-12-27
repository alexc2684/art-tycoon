#!/usr/bin/env python3
"""Resumable, evidence-driven edit → test → review loop for the Gallery Row project."""
import argparse
import datetime
import difflib
import fcntl
import json
from pathlib import Path
import re
import subprocess
import sys
import uuid

import gates
from gates import ROOT, HARNESS, SOURCE, BUNDLE, fingerprint, file_hash
import review

HOME = ROOT/'.quality'
RUNS = HOME/'runs'
FINAL = {'ready','preview_passed','checked','failed'}
LIMIT_NO_GAIN = 3


def write(path, text):
    tmp = path.with_name('.'+path.name+'.writing')
    tmp.write_text(text)
    tmp.replace(path)


def dump(path, data):
    write(path, json.dumps(data, indent=2, ensure_ascii=False)+'\n')


def save(run, state):
    dump(run/'state.json',state)
    if (HARNESS/'report.py').is_file():
        from report import write_report
        write_report(run,state)


def report_status(run,s):
    print(f"{s['id']} · {s['status']} · {len(s['rounds'])}/{s['max_rounds']} rounds")
    if s.get('message'): print(s['message'])
    if s.get('pending'): print('Request',run/s['rounds'][-1]['id']/s['pending']/'prompt.md')
    if s.get('best'): print('Retained source',run/s['best']/'game')
    print('Report',run/'index.html')


def get_run(name):
    if not name:
        if not (HOME/'latest').is_file(): raise ValueError('No prior run. Start a new run first.')
        name=(HOME/'latest').read_text().strip()
    if not re.fullmatch(r'[a-zA-Z0-9_-]+',name): raise ValueError('Invalid run ID')
    run=RUNS/name
    return run,json.loads((run/'state.json').read_text())


def by_id(state,key):
    return next(x for x in state['rounds'] if x['id']==key)


def verify(run,s,row):
    game=run/row['id']/'game'
    if file_hash(run/'brief.md')!=s['brief_hash']: raise ValueError('The brief changed mid-run. Start a fresh run.')
    if fingerprint(game)!=row['fingerprint']: raise ValueError('The tested source changed. Start a fresh run.')
    if row['digest'] and file_hash(game/BUNDLE)!=row['digest']: raise ValueError('The packaged build changed after testing.')
    for name,digest in row['evidence'].items():
        if file_hash(game.parent/name)!=digest: raise ValueError('Test evidence changed after capture.')
    return game


def create(args):
    run=RUNS/(datetime.datetime.now().strftime('%Y%m%d-%H%M%S-')+uuid.uuid4().hex[:6])
    brief=(args.brief or HARNESS/'BRIEF.md').read_text().strip()
    if not brief: raise ValueError('Empty brief')
    if args.task: brief+='\n\n## Owner request for this run\n\n'+args.task.strip()
    if args.baseline and not args.baseline.is_dir(): raise ValueError('Missing baseline folder')
    run.mkdir(parents=True)
    write(run/'brief.md',brief+'\n')
    if args.baseline:
        ref=run/'references'
        ref.mkdir()
        for name in args.baseline.glob('*.png'):
            if not name.name.startswith('diff-'): (ref/name.name).write_bytes(name.read_bytes())
        if len(list(ref.glob('*.png')))!=18: raise ValueError('Expected exactly 18 approved PNGs')
    src=SOURCE
    if args.from_run:
        prior,old=get_run(args.from_run)
        if not old.get('best'): raise ValueError('That run has no tested candidate')
        src=verify(prior,old,by_id(old,old['best']))
        if not args.brief and not args.task: write(run/'brief.md',(prior/'brief.md').read_text())
    state=dict(id=run.name,offline=args.offline,task=args.task,brief_hash=file_hash(run/'brief.md'),
               max_rounds=args.max_rounds,rounds=[],best=None,pending=None,status='testing',message='',
               check_only=args.command=='check',stalls=0)
    gates.snapshot(src,run/'initial')
    state['initial_hash']=fingerprint(run/'initial')
    write(HOME/'latest',run.name+'\n')
    dump(run/'state.json',state)
    return run,state


def begin(run,s,base=None,changes=None,change='Original project',retry=False):
    if base:
        source=verify(run,s,base)
    else:
        source=run/'initial'
        if fingerprint(source)!=s['initial_hash']: raise ValueError('Original snapshot changed')
    key=f"round-{len(s['rounds'])+1:02}"
    folder=run/key
    if folder.exists(): folder.rename(run/(key+'-interrupted-'+uuid.uuid4().hex[:6]))
    game=folder/'game'
    gates.snapshot(source,game)
    for rel,text in (changes or {}).items(): (game/rel).write_text(text)
    fp=fingerprint(game)
    if not retry and any(r['fingerprint']==fp for r in s['rounds']):
        raise ValueError('Proposal repeats a tested version. Choose a different fix.')
    # The delta is always relative to the original, even after rolling back a bad idea.
    diff=[]
    for path in sorted((game/'World').rglob('*')):
        if not path.is_file(): continue
        rel=path.relative_to(game)
        old=run/'initial'/rel
        if old.read_bytes()!=path.read_bytes():
            diff.extend(difflib.unified_diff(old.read_text().splitlines(True),path.read_text().splitlines(True),
                         fromfile='a/'+str(rel),tofile='b/'+str(rel)))
    write(folder/'changes.diff',''.join(diff))
    print(f"{key} · {change[:220]}",flush=True)
    outcome=gates.evaluate(game,folder,s['offline'],run/'references' if (run/'references').exists() else None)
    if fp!=fingerprint(game): raise ValueError('Source changed during checks')
    required={'Build','Game rules','Visuals','Gameplay'}
    if not s['offline']: required.add('Browser')
    missing=required-{c['group'] for c in outcome['checks']}
    if missing or not outcome['digest'] and all(c['ok'] for c in outcome['checks']):
        outcome['unavailable'].append('missing evidence')
        outcome['checks'].append(dict(name='Check coverage',group='Build',ok=False,
                                      detail='Missing required evidence '+', '.join(sorted(missing))))
    evidence={str(p.relative_to(folder)):file_hash(p) for p in folder.glob('*/*') if p.is_file()
              and p.parent.name in ('gameplay','visual','cast','browser')}
    evidence.update({p.name:file_hash(p) for p in folder.glob('*.log') if p.is_file()})
    row=dict(id=key,base=base['id'] if base else None,change=change,fingerprint=fp,
             reviews=[],evidence=evidence,**outcome)
    s['rounds'].append(row)
    s.update(status='evaluated',pending=None,message='',ticket=None)
    failures=[c for c in row['checks'] if not c['ok']]
    print(f"  {len(row['checks'])-len(failures)}/{len(row['checks'])} passed",flush=True)
    for c in failures: print('  ×',c['name'],str(c['detail'])[:155],flush=True)
    advance(run,s)


def finish(run,s,status,message):
    s.update(status=status,message=message,pending=None,ticket=None)
    save(run,s)


def ask(run,s,role):
    row=s['rounds'][-1]
    best=by_id(s,s['best']) if s.get('best') else row
    base=best if role=='edit' else row
    request=run/row['id']/role
    request.mkdir(exist_ok=True)
    images=[]
    for key in dict.fromkeys([row['id'],best['id'] if role=='edit' else row.get('base')]):
        if key:
            for suite,name in (('visual','sheet.jpg'),('cast','sheet.jpg'),('browser','sheet.jpg'),
                               ('browser','career.jpg'),('browser','dialogue.jpg')):
                img=run/key/suite/name
                if img.is_file(): images.append(str(img.relative_to(run)))
    s.update(status='waiting',pending=role,ticket=uuid.uuid4().hex,working=base['id'],message='')
    write(request/'prompt.md',review.make_prompt(run,s,row,role,base))
    dump(request/'schema.json',review.EDIT if role=='edit' else review.REVIEW)
    dump(request/'images.json',images)
    s['request_hash']={name:file_hash(request/name) for name in ('prompt.md','schema.json','images.json')}
    save(run,s)


def advance(run,s):
    row=s['rounds'][-1]
    ok=bool(row['checks']) and all(c['ok'] for c in row['checks'])
    if row.get('unavailable'):
        return finish(run,s,'blocked','Required tools unavailable · '+', '.join(row['unavailable'])+'. Fix the environment and resume with --retry.')
    if s['check_only']:
        s['best']=row['id']
        return finish(run,s,'checked' if ok else 'failed','Automated checks only. Independent review is still required.')
    if ok and all(review.accepts(a) for a in row['reviews']):
        if len(row['reviews'])<2:
            return ask(run,s,'review' if not row['reviews'] else 'confirm')
        verify(run,s,row)
        s['best']=row['id']
        if s['offline']: return finish(run,s,'preview_passed','Two reviews passed. WebGL and interface verification are still required.')
        return finish(run,s,'ready','All checks and both independent reviews passed on this build.')
    improved=not s.get('best') or review.rank(row)>review.rank(by_id(s,s['best']))
    if improved: s.update(best=row['id'],stalls=0)
    else: s['stalls']+=1
    if len(s['rounds'])>=s['max_rounds'] or s['stalls']>=LIMIT_NO_GAIN:
        why='Round budget reached' if len(s['rounds'])>=s['max_rounds'] else 'Three attempts without improvement'
        return finish(run,s,'paused',why+'. Inspect the evidence, then resume with --extend N.')
    ask(run,s,'edit')


def drive(run,s,auto=False,reply=None,agent=None):
    if agent is None: agent=review.codex
    if reply is not None and not s.get('pending'): raise ValueError('There is no outstanding request')
    while s.get('pending') and (auto or reply is not None):
        row=s['rounds'][-1]
        role=s['pending']
        request=run/row['id']/role
        base=by_id(s,s['working'])
        game=verify(run,s,base)
        verify(run,s,row)
        if row.get('base'): verify(run,s,by_id(s,row['base']))
        for name,h in s['request_hash'].items():
            if file_hash(request/name)!=h: raise ValueError('Review packet changed. Start a fresh run.')
        images=[run/p for p in json.loads((request/'images.json').read_text())]
        if reply is not None: data,reply=reply,None
        else:
            print('  Requesting independent agent · '+role,flush=True)
            data=agent(request,game,images)
        review.validate(data,review.EDIT if role=='edit' else review.REVIEW,s['ticket'])
        verify(run,s,row)
        verify(run,s,base)
        if role=='edit':
            changes=review.proposed_changes(game,data)
            dump(request/'accepted.json',data)
            begin(run,s,base,changes,data['hypothesis'])
        else:
            dump(request/'accepted.json',data)
            row['reviews'].append(data)
            print(' ',role,review.marks(data),flush=True)
            advance(run,s)


def positive(x):
    n=int(x)
    if n<1: raise argparse.ArgumentTypeError('Must be positive')
    return n


def parser():
    ap=argparse.ArgumentParser(description=__doc__)
    subs=ap.add_subparsers(dest='command',required=True)
    for key in ('start','check','resume','status'):
        p=subs.add_parser(key)
        if key in ('start','check'):
            p.add_argument('--brief',type=Path,help='Replace the default project brief')
            p.add_argument('--task',default='',help='Append a specific goal to the project brief')
            p.add_argument('--offline',action='store_true',help='Preview only. Never grants release status')
            p.add_argument('--baseline',type=Path,help='Directory of 18 explicitly approved reference images')
            p.add_argument('--max-rounds',type=positive,default=8 if key=='start' else 1)
            p.add_argument('--from-run',help='Use the retained candidate from a prior run')
        if key in ('resume','status'): p.add_argument('id',nargs='?')
        if key in ('start','resume'): p.add_argument('--auto',action='store_true',help='Use fresh read-only Codex CLI sessions')
        if key=='resume':
            p.add_argument('--response',type=Path,help='Supply one structured response from another reviewer')
            p.add_argument('--retry',action='store_true',help='Re-run an unavailable suite on the same source')
            p.add_argument('--extend',type=positive,help='Increase a paused budget by N rounds')
    return ap


def main(argv=None):
    args=parser().parse_args(argv)
    if args.command=='status':
        report_status(*get_run(args.id))
        return 0
    HOME.mkdir(exist_ok=True)
    with (HOME/'active.lock').open('a') as lock:
        try: fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        except BlockingIOError: raise ValueError('A quality run is active. Check its status.')
        fresh=args.command!='resume'
        run,s=create(args) if fresh else get_run(args.id)
        try:
            if not fresh and s['status'] in FINAL:
                report_status(run,s)
                return int(s['status']=='failed')
            if fresh or s['status']=='testing':
                print(run,flush=True)
                begin(run,s)
            elif s['status']=='blocked':
                if not args.retry: raise ValueError(s['message'])
                s['max_rounds']+=1
                begin(run,s,s['rounds'][-1],change='Recheck environment',retry=True)
            elif s['status']=='paused':
                if not args.extend: raise ValueError(s['message'])
                s.update(max_rounds=s['max_rounds']+args.extend,stalls=0)
                ask(run,s,'edit')
            response=getattr(args,'response',None)
            drive(run,s,getattr(args,'auto',False),json.loads(response.read_text()) if response else None)
        except (KeyboardInterrupt,ValueError,OSError,subprocess.TimeoutExpired,RuntimeError) as e:
            # Recover the last completed transaction. Never mark an interrupted round successful.
            prior=json.loads((run/'state.json').read_text())
            prior['message']=str(e) if str(e) else 'Interrupted. Resume this run to continue.'
            save(run,prior)
            report_status(run,prior)
            return 2
        report_status(run,s)
        return {'failed':1,'blocked':2,'paused':3,'waiting':4}.get(s['status'],0)


if __name__=='__main__':
    try: sys.exit(main())
    except (ValueError,OSError) as error:
        print(error,file=sys.stderr)
        sys.exit(2)
