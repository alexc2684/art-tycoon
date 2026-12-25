'use strict';

// JSON-lines bridge: the Python host calls the real deterministic mind engine.
const fs = require('node:fs');
const mind = require('./mind.cjs');

function main(request) {
  switch (request.op) {
    case 'start': return mind.start(request.id);
    case 'advance': return mind.advance(request.state, request.event || {});
    case 'remember': return mind.remember(request.state, request.owner, request.reply);
    case 'settle': return mind.settle(request.state, request.sale || {});
    default: throw new Error(`unknown operation: ${request.op}`);
  }
}

let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => { input += chunk; });
process.stdin.on('end', () => {
  try {
    const request = JSON.parse(input);
    process.stdout.write(JSON.stringify({ ok: true, value: main(request) }));
  } catch (error) {
    process.stdout.write(JSON.stringify({ ok: false, error: String(error.message || error) }));
    process.exitCode = 1;
  }
});
