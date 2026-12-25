"""Second voice pass on exactly the same six scripts and same engine decisions."""
from trial import *
from editor import grade
def run(m,c):
    for attempt in (1,2):
        path=play(m,c,attempt,'guided')
        grade(path)
        if json.loads(path.read_text()).get('judgment',{}).get('accepted'):break
if __name__=='__main__':
    with cf.ThreadPoolExecutor(9) as pool:
        futures=[pool.submit(run,m,c) for m in SHORTLIST if not m.startswith('ollama/') for c in b.CASES]
        for m in b.LOCAL[:3]:
            for c in b.CASES:run(m,c)
            try:b.request(b.OLLAMA,'generate',dict(model=m[7:],keep_alive=0,stream=False),timeout=20)
            except ModelError:pass
        for task in futures:task.result()
