'use strict';
// Only run the simulation and pub choreography in this isolated test process.
// The build wrapper, access logic and network stack never execute here.
const fs=require('node:fs'),vm=require('node:vm'),{gunzipSync}=require('node:zlib');
const assert=require('node:assert/strict');
module.exports=function hosted(file){
 const html=fs.readFileSync(file,'utf8');
 const code=gunzipSync(Buffer.from(html.match(/H4sI[A-Za-z0-9+/=]{100000,}/)[0],'base64')).toString();
 function part(from,to){
  const i=code.indexOf(from),j=code.indexOf(to,i);
  assert(i>=0&&j>i);return code.slice(i,j)
 }
 const rules=part('var w0={bob:','var ln="#283b34"'),pub=part('var F_=[["bob","ruby"','var{PI:vs');
 return vm.runInNewContext(rules+';'+pub+';({Career:yo,PEOPLE:ke,beginConversation:Cr,prepareTurn:xc,suggestions:kp,awareness,Chatter:d0})',
  {structuredClone},{timeout:3000,contextCodeGeneration:{strings:false,wasm:false}})
};
