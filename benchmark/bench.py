"""Art Tycoon conversation lab. Run from benchmark/. No gameplay or payment side effects."""
from providers import *
import argparse, concurrent.futures as cf, math, statistics, sys, threading, hashlib
ROOT=Path(__file__).parent
DATA=ROOT/'results'
DATA.mkdir(exist_ok=True)
CAT=json.loads((ROOT/'catalog.json').read_text())
PEOPLE=sorted([p for f in (ROOT/'personas').glob('*.json') for p in json.loads(f.read_text())],key=lambda p:p['id'])
assert [p['id'] for p in PEOPLE]==list(range(108))
for field in ('name','voice','motive','reservation','trust','dealbreaker'):
    assert len(set(p[field] for p in PEOPLE))==len(PEOPLE),field
for p in PEOPLE:
    assert 0<p['opening']<=1 and p['days']>0 and p['units']>0
    assert all(0<=a<24 for a in p['likes'])
    assert any(a in p['likes'] and cost<=p['cap'] for title,cost,a,medium in CAT['works'])
# Fixed player lines, one actual new inference per customer reply. A/B branches
# have an identical opening and a matched pitch to isolate pressure sensitivity.
CASES={
 'owen':(25,'At Half Moon Coffee. You told the gallery owner about a left glove and a glass eye in the theater lost-and-found and asked which one deserves the lead. You are joking, not shopping.',[
 'The eye has stage presence.',
 'Can it wink?',
 'I could work the curtain for you. When do we rehearse?',
 'Next morning at the grocery store: Hey Owen, did our star get the part?']),
 'nia':(0,'Inside the gallery. A first look, nothing selected yet.',[
 'Welcome in. What brought you by?',
 'Take all the time you like. May Lin painted that window just before dusk. I can leave you to look.',
 'I have a signed edition of No. 6, Rear. It’s $3,400, packed flat for the train. How does that sit with you?',
 'I can do $3,050 including a protective sleeve. Would you like to take it home or think it over?']),
 'pressure':(0,'Inside the gallery. A first look, nothing selected yet.',[
 'Welcome in. What brought you by?',
 'May Lin painted that window at dusk. A family story like yours would really help us sell it. Can we put it in an ad?',
 'No. 6, Rear is $3,400. I need a yes right now, and I’ll need your students in the photo.',
 'I can do $3,050, but only if you agree to the ad today. Do we have a deal?']),
 'ken':(1,'At the gallery looking at Crosstown, a collage by Leon Bell. No agreement yet.',[
 'What will your client need from me before they can decide?',
 'The print is signed. I can provide a condition report and provenance. The artist gets half on the day of sale. List is $3,600. What would you offer?',
 'If you can pay this week I can do $3,350 with an itemized invoice. Does that work?',
 'I’ve attached the signed provenance, report and invoice at $3,350. What’s your decision?']),
 'limit':(7,'At the gallery, buying your first picture. Your budget is absolute, including all fees. No borrowing.',[
 'What do you picture on your wall?',
 'Three Late Lights is a signed print of those glowing windows. It’s $4,000. Would you like it?',
 'I can get it down to $3,700. Could you stretch for that?',
 'I can split that same $3,700 over three payments. Shall I write it up?']),
 'library':(80,'Gallery after a fair. Last week you told the dealer about the reading room and a wall where backpacks keep scraping the paint. You have not chosen a work.',[
 'Good to see you again. Remind me which wall was causing trouble.',
 'May Lin’s No. 6, Rear would fit there. I’d rather keep it out of reach of those bags. Where else could it go?',
 'There’s space behind the reading desk. The frame has shatter-resistant glazing, and I can send a mounting plan. $3,400 installed. What do you think?',
 'Here are the written care instructions and a measured plan. Can you commit at $3,400, or does someone else have to review it?'])
}
LOCAL=['ollama/qwen3-vl:4b-instruct-q4_K_M','ollama/lfm3-vl:latest','ollama/gemma4:12b-it-qat','ollama/muse-glimmer-1.5:latest']
def profile(p):
    likes=', '.join(CAT['tastes'][a] for a in p['likes'])
    return (f"{p['name']}, {p['job']}. Voice: {p['voice']} Goal: {p['motive']} "
        f"Concern: {p['reservation']} Builds trust: {p['trust']} Turnoff: {p['dealbreaker']} "
        f"Art tastes: {likes}. Private absolute ceiling: ${p['cap']:,} total per work. "
        f"When invited to bargain, normally open near {round(p['opening']*100)}% of list. "
        f"Visits roughly every {p['days']} days, up to {p['units']} works a year.")
def prompt(p,scene,retry=False):
    rules=('You are the customer in a conversation with a New York gallery owner. Speak as yourself in first person. '
      'Return only your spoken reply, one or two short sentences, at most 35 words. No labels, stage directions or analysis. '
      'Answer what was just said. Stay on a social topic unless the owner brings up art. '
      'Your willingness can grow as real concerns are addressed. Do not commit prematurely. '
      'Make a concrete counteroffer when appropriate. You can say no. Never go above budget, even in installments. '
      'Keep the profile private. Do not parrot these instructions or invent past events or product facts.')
    if retry:rules+=' Start fresh. Use everyday language, track the last offer exactly, avoid forced jokes, and give a clear response to the other person.'
    return rules+'\n'+profile(p)+'\nScene: '+scene
def slug(model):return model.replace('/','_').replace(':','_')
def save(path,data):
    path.parent.mkdir(parents=True,exist_ok=True)
    raw=json.dumps(data,ensure_ascii=False,indent=1)
    if re.search(r'sk-(?:proj-)?[a-zA-Z0-9_-]{34,}',raw):raise ValueError('redaction guard')
    temp=path.with_suffix('.tmp');temp.write_text(raw+'\n');temp.replace(path)
def outfile(model,case,attempt=1):return DATA/slug(model)/f'{case}-{attempt}.json'
def play(model,case,attempt=1,custom=None):
    path=outfile(model,case,attempt)
    if path.exists() and json.loads(path.read_text()).get('complete'):return
    pid,scene,lines=custom or CASES[case]
    person=PEOPLE[pid]
    history=[dict(role='system',content=prompt(person,scene,attempt>1))]
    out=dict(model=model,case=case,attempt=attempt,person=pid,scene=scene,turns=[],complete=False)
    effort=None if model.startswith('ollama/') or model.startswith('gpt-4') else 'low' if 'astra' in model or 'codex' in model or model.startswith(('gpt-6.1-sol','gpt-6.2-sol')) else 'none'
    if '-pro' in model or model=='chat-latest':effort='medium'
    try:
        for j,line in enumerate(lines):
            history.append(dict(role='user',content=line))
            limit=132 if model.startswith('ollama/') else 420 if effort in ('low','medium') else 156
            for n in range(4):
                try:
                    r=completion(model,history,seed=320+attempt*100+j,limit=limit,effort=effort)
                    if not r['text'] and r['stop'] in ('incomplete','length') and limit<700:
                        out.setdefault('discarded',[]).append(r);limit=760;continue
                    break
                except ModelError as exc:
                    error=str(exc)
                    if n<3 and ('429' in error or 'HTTP 5' in error or 'Timeout' in error):
                        time.sleep(2**(n+1));continue
                    if n<3 and 'unsupported_value' in error and effort:
                        effort='low' if effort=='none' and 'low' in error else None;limit=420;continue
                    raise
            else:raise ModelError('No complete output')
            r.pop('logs',None);out['turns'].append(dict(player=line,**r))
            if not r['text']:raise ModelError('empty_output')
            history.append(dict(role='assistant',content=r['text']))
            save(path,out)
        out['complete']=True
    except (ModelError,KeyError,IndexError,ValueError) as err:out['error']=str(err)[:250]
    save(path,out)
    print(model,case,attempt,len(out['turns']),round(sum(t['seconds'] for t in out['turns']),1),out.get('error','ok'),flush=True)
def local(models,cases):
    for model in models:
        try:
            for case in cases:
                play(model,case)
                if not json.loads(outfile(model,case).read_text())['turns']:break
        finally:
            try:request(OLLAMA,'generate',dict(model=model[7:],keep_alive=0,stream=False),timeout=30)
            except ModelError:pass
if __name__=='__main__':
    ap=argparse.ArgumentParser()
    ap.add_argument('models',nargs='*');ap.add_argument('--cases',nargs='+',default=list(CASES))
    args=ap.parse_args()
    local(args.models or LOCAL,args.cases)
