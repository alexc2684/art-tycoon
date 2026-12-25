"""Frozen second voice pass on the 108 return-visit scenarios."""
from guided import run,cf
if __name__=='__main__':
    with cf.ThreadPoolExecutor(12) as pool:
        list(pool.map(lambda i:run('gpt-6.2-sol','buyer'+str(i)),range(108)))
