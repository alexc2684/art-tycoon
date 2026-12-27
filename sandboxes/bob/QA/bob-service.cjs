'use strict';
require('../../gallery-row/QA/mock-only.cjs');
const assert = require('node:assert/strict');
const service = require('../server/dialogue-service.cjs');

const base = {
  id: 'bob', intent: 'chat', place: 'gallery', city: 'Alder Cove', day: 1,
  work: null, amount: null, mood: 'guarded', facts: 'Bob is looking at The Red Sail.',
  history: [{owner: 'Hello.', reply: 'Just looking.'}],
  message: 'Did you fish out of this harbor?', options: ['Who taught you?']
};
const closing = {...base, facts: base.facts + ' This is the last line.'};
const calls = [];
function mock(...lines) {
  return async (_, req) => {
    calls.push(JSON.parse(req.body));
    const line = lines.shift();
    return {ok: true, json: async () => ({output_text: JSON.stringify({line, choices: base.options})})};
  };
}

async function run() {
  assert.equal(service.profileFor('bob').name, 'Bob');
  assert.throws(() => service.validate({...base, id: 'bob2'}), /id must/);
  assert.throws(() => service.validate({...base, amount: 350}), /amount is only/);
  process.env.OPENAI_API_KEY = 'mock-only';
  const first = await service.dialogue(base, {fetch: mock('Since I could reach the rail.')});
  assert.equal(first.line, 'Since I could reach the rail.');
  assert.deepEqual(first.choices, base.options);
  const [instructions, user] = calls[0].input.map(x => x.content[0].text);
  assert.match(instructions, /Bob.*fisherman.*The Red Sail/);
  assert.deepEqual(JSON.parse(user).recent_dialogue, base.history);
  assert.equal(JSON.parse(user).latest_owner_line, base.message);
  const last = await service.dialogue(closing, {fetch: mock('How about you?', 'Always. Be seeing you.')});
  assert.equal(last.line, 'Always. Be seeing you.');
  assert.equal(last.choices, undefined);
  assert.equal(calls.length, 3);
  const invalid = await service.dialogue(closing, {fetch: mock('Anything else?', 'And you？')});
  assert.equal(invalid.fallback, true);
  assert.doesNotMatch(invalid.line, /[?？]/);
  const sale = await service.dialogue({...closing, intent: 'accept', amount: 350},
    {fetch: mock('Fine, $200.', 'Fine, $350.')});
  assert.equal(sale.line, 'Fine, $350.');
  assert.equal(sale.choices, undefined);
  delete process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_KEY_FILE;
  const offline = await service.dialogue(closing, {fetch: mock()});
  assert.equal(offline.reason, 'not_configured');
  assert.equal(calls.length, 7);
  console.log('Bob: persona, history, replies, closing, authorized prices and offline fallback passed.');
}

run().catch(error => { console.error(error); process.exitCode = 1; });
