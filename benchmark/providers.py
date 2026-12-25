"""Small transport layer. Keys are read in memory and only sent to the fixed OpenAI endpoint."""
import json, os, re, time, urllib.error, urllib.request
from pathlib import Path
from functools import lru_cache

OPENAI='https://api.openai.com/v1'
OLLAMA='http://127.0.0.1:11434/api'
class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self,*args,**kwargs):return None
class ModelError(Exception):pass
@lru_cache(1)
def key():
    value=os.getenv('OPENAI_API_KEY')
    if not value:
        location=os.getenv('OPENAI_KEY_FILE')
        if not location: raise ModelError('no_key')
        match=re.search(r'\bsk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{36,}',Path(location).expanduser().read_text())
        if not match:raise ModelError('key_not_found')
        value=match[0]
    return value.strip()
def request(host,route,payload=None,timeout=90):
    assert host in (OPENAI,OLLAMA)
    headers={'Content-Type':'application/json'}
    if host==OPENAI:headers['Authorization']='Bearer '+key()
    data=json.dumps(payload).encode() if payload is not None else None
    req=urllib.request.Request(host+'/'+route,data,headers)
    try:
        with urllib.request.build_opener(NoRedirect).open(req,timeout=timeout) as resp:
            obj=json.load(resp)
    except urllib.error.HTTPError as ex:
        try:
            detail=json.load(ex).get('error',{})
            if isinstance(detail,str):
                detail={'message':detail}
            safe=re.sub(r'sk-[\w-]+|https?://\S+|/Users/\S+','[redacted]',str(detail.get('message','')))[:200]
            raise ModelError(f"HTTP {ex.code} {detail.get('code') or ''} {safe}") from None
        except (ValueError,AttributeError):raise ModelError(f'HTTP {ex.code}') from None
    except (OSError,ValueError) as ex:raise ModelError(type(ex).__name__) from None
    if 'error' in obj and obj['error']:raise ModelError('provider_error')
    return obj
def completion(model,messages,*,seed=320,judge=False,limit=100,effort=None):
    start=time.perf_counter()
    if model.startswith('ollama/'):
        name=model[7:]
        opts={'num_ctx':3072,'num_predict':limit,'temperature':0 if judge else .65,'seed':seed}
        body=dict(model=name,messages=messages,options=opts,stream=False,keep_alive='3m')
        if not name.startswith('qwen3-vl'):
            body['think']='low' if name.startswith('gpt-oss:') else False
        if judge:body.update(logprobs=True,top_logprobs=10)
        try:res=request(OLLAMA,'chat',body,150)
        except ModelError as e:
            if 'think' not in str(e) or 'think' not in body:raise
            del body['think'];res=request(OLLAMA,'chat',body,150)
        text=res['message']['content']
        logs=res.get('logprobs') or []
        usage=[res.get('prompt_eval_count',0),res.get('eval_count',0)]
        actual=res.get('model');reason=res.get('done_reason')
    elif judge or model.startswith(('gpt-4','gpt-5-search')):
        body=dict(model=model,messages=messages,max_completion_tokens=limit,store=False)
        if not model.startswith('gpt-5-search'):body['temperature']=0 if judge else .65
        if judge:
            body.update(logprobs=True,top_logprobs=15)
            # Equal bias on all five single-token labels suppresses whitespace
            # and explanations without favoring a grade. GPT-4.1: A..E = 32..36.
            if limit==1:body['logit_bias']={str(n):35 for n in range(32,37)}
        res=request(OPENAI,'chat/completions',body)
        c=res['choices'][0];text=c['message'].get('content') or ''
        logs=(c.get('logprobs') or {}).get('content') or []
        usage=[res['usage']['prompt_tokens'],res['usage']['completion_tokens']]
        actual=res['model'];reason=c.get('finish_reason')
    else:
        body=dict(model=model,input=messages,max_output_tokens=limit,store=False)
        if effort:body['reasoning']={'effort':effort}
        res=request(OPENAI,'responses',body,115)
        text=''.join(c.get('text','') for item in res['output'] for c in item.get('content',[]) if c.get('type')=='output_text')
        actual=res['model'];usage=[res['usage']['input_tokens'],res['usage']['output_tokens']]
        reason=res['status'];logs=[]
    return dict(text=text.strip(),seconds=round(time.perf_counter()-start,3),usage=usage,actual=actual,stop=reason,logs=logs[:2] if judge else [])
