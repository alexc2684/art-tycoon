import assert from 'node:assert/strict';
import { clearSpeech, recordSpeech, recentSpeech, speechFollowup } from '../World/quarry/overheard.js';

const town = { time: 0, actors: new Map([['teo', {}], ['player', {}], ['late-arrival', {}]]) };
const heardBy = new Set(['teo', 'player']);
const canHear = (_town, listener, speaker) => listener !== speaker && heardBy.has(listener);
const line = (id, withId, text, key) => ({ id, with: withId, line: text, key });

assert.equal(recordSpeech(town, line('andy', 'ines', 'I was thinking flowers.', 'a1'), canHear), true);
assert.equal(recordSpeech(town, line('andy', 'ines', 'I was thinking flowers.', 'a1'), canHear), false, 'stable beat keys deduplicate across frames');
assert.equal(recordSpeech(town, line('ines', 'andy', 'Pick a low vase. I like to see who’s laughing.', 'a2'), canHear), true);

let events = recentSpeech(town, 'teo');
assert.deepEqual(events.map(e => e.id), ['andy', 'ines']);
assert.deepEqual(events.map(e => e.line), ['I was thinking flowers.', 'Pick a low vase. I like to see who’s laughing.']);
assert.deepEqual(recentSpeech(town, 'andy').map(e => e.id), ['andy', 'ines'], 'direct participants keep the whole exchange together');
assert.equal(recentSpeech(town, 'late-arrival').length, 0, 'a listener who was not present cannot recover the exchange');
assert.deepEqual(speechFollowup(events, 'teo', ''), {
  question: 'Why a low vase?',
  reply: 'Inés wanted a low vase so she could see who was laughing.'
});
assert.deepEqual(speechFollowup(events, 'teo', 'Why a low vase?'), {
  question: 'Why a low vase?',
  reply: 'Inés wanted a low vase so she could see who was laughing.'
});
assert.equal(speechFollowup(events, 'teo', 'Did Inés buy the flowers?'), null, 'unsupported claims are not confirmed');
assert.equal(speechFollowup(events, 'teo', 'What did Andy just say?').reply, 'Andy said, “I was thinking flowers.”');
assert.equal(speechFollowup(events, 'player', 'What did she just say?').reply, 'Inés said, “Pick a low vase. I like to see who’s laughing.”');
assert.equal(speechFollowup(events, 'ines', 'Why a low vase?').reply, 'Andy wanted flowers. I still want to see who’s laughing across the table.');
assert.equal(speechFollowup(events, 'andy', 'Why a low vase?').reply, 'I suggested flowers. Inés wants to see the faces across the table.');

// A separate table is selected as one coherent exchange, never merged with a
// different conversation merely because both are fresh.
recordSpeech(town, line('julia', 'teo', 'I miss the part where we split a pastry.', 'b1'), canHear);
assert.deepEqual(recentSpeech(town, 'teo').map(e => e.id), ['julia']);
assert.equal(recentSpeech(town,'teo','a2').at(-1).id,'ines','recognize another table’s displayed line if actually witnessed');
town.time=91;assert.deepEqual(recentSpeech(town,'teo'),[],'stale lines expire');
clearSpeech(town);
assert.deepEqual(recentSpeech(town, 'teo'), []);
assert.equal(speechFollowup([], 'teo', 'What did you just say?'), null);

console.log('overheard: witnessed, bounded pub memory and grounded callbacks pass');
