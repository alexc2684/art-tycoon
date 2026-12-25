"""Post-hoc edit test. Replay just the last line when a work has been sold."""
from trial import b,plans,instruction,valid_line,completion,cf,json
from editor import grade
from pathlib import Path
def run(original):
    first=json.loads(original.read_text())
    if first.get('variant')!='gone':return
    pid=first['person']; p=b.PEOPLE[pid]; case=first['case'];model=first['model']
    for attempt in (1,2):
        path=b.DATA/'variation'/f'{case}-{attempt}.json'
        if not path.exists():
            step=plans[case]['steps'][-1]
            sys=instruction(p,step,'At an art gallery with the dealer you met before.',attempt==2)
            sys+=(' The owner has just told you the artwork sold. React in your own register. '
              'Do not echo the question, give a polite summary, or recite your job. '
              'Let a small specific detail from the earlier exchange or your own plans color your reaction. '
              'You can be relieved, disappointed, amused or practical. Do not request a substitute or agree to buy. '
              'Never open with yes, yeah, or no. A fragment is fine.')
            msgs=[dict(role='system',content=sys)]
            for turn in first['turns'][:3]:
                msgs.extend([dict(role='user',content=turn['player']),dict(role='assistant',content=turn['text'])])
            msgs.append(dict(role='user',content=first['turns'][-1]['player']))
            result=completion(model,msgs,limit=420,effort='low')
            result.pop('logs',None)
            row={**first,'architecture':'variation','attempt':attempt,'turns':first['turns'][:3]+[{**first['turns'][-1],**result,'moneyOK':valid_line(step['decision'],result['text'])}]}
            row.pop('judgment',None)
            b.save(path,row)
        grade(path)
        if json.loads(path.read_text()).get('judgment',{}).get('accepted'):break
if __name__=='__main__':
    paths=list((b.DATA/'guided-gpt-6.2-sol').glob('buyer*-1.json'))
    with cf.ThreadPoolExecutor(9) as pool:list(pool.map(run,paths))
