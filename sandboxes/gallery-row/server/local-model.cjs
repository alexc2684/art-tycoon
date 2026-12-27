'use strict';
const {randomUUID} = require('node:crypto');

// Explicit loopback only. A local proxy can expose cloud aliases, so inspect
// the exact installed model and require a local artifact before inference.
async function localResponse(model, prompt, fetchImpl, signal) {
  const fail = reason=>({reason});
  if (!/^[a-zA-Z0-9_.-]+(?::[a-zA-Z0-9_.-]+)?$/.test(model) || /cloud/i.test(model)) return fail('local_model_invalid');
  async function post(route,body) {
    const response = await fetchImpl('http://127.0.0.1:11434/api/'+route,{
      method:'POST',redirect:'error',signal,
      headers:{'content-type':'application/json'},body:JSON.stringify(body)
    });
    return response.ok ? response.json() : null;
  }
  const info = await post('show',{model});
  if (!info || info.remote_model || info.remote_host || info.details?.remote_model ||
      info.details?.remote_host || !info.details?.format || info.details.format==='cloud' ||
      !info.model_info || !Object.keys(info.model_info).length) return fail('local_model_unavailable');
  if (signal.aborted) return fail('cancelled');
  const result = await post('chat',{
    model, stream:false, think:false, messages:prompt.input,
    format:prompt.text.format.schema, options:{num_predict:prompt.max_output_tokens}
  });
  if (!result || result.done!==true || result.error || result.done_reason==='length' ||
      result.model && result.model !== model && result.model !== model+':latest') return fail('local_model_failed');
  const input_tokens = result.prompt_eval_count, output_tokens = result.eval_count;
  return {
    body:{id:'local-'+randomUUID(),model:result.model||model,status:'completed',
      usage:{input_tokens,output_tokens,total_tokens:input_tokens+output_tokens},
      output_text:result.message?.content}
  };
}
module.exports = {localResponse};

