'use strict';
// A single packet per subprocess. No listening socket or arbitrary file access.
const {dialogue}=require('./dialogue-service.cjs');
let data='';
process.stdin.setEncoding('utf8');
process.stdin.on('data',chunk=>{data+=chunk;if(data.length>16000)process.exit(1)});
process.stdin.on('end',async()=>{
 try{const result=await dialogue(JSON.parse(data));process.stdout.write(JSON.stringify(result))}
 catch{process.stdout.write('{"fallback":true}')}
});
