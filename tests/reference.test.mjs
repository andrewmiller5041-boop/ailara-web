import test from 'node:test';
import assert from 'node:assert/strict';
import { buildRequest } from '../server/tasks.js';
import { CHAT_SYSTEM } from '../server/prompts.js';
import { referenceFor, topicsFor, exerciseNotes } from '../server/reference.js';

const u = (content) => ({ role: 'user', content });
const system = (messages, planStatus = 'PRO=NO, CITATIONS_ENABLED=NO') => buildRequest({
  task: 'coach', vars: { profile: 'Name: Sam', planStatus, memory: 'none', imageContext: 'none' }, messages,
}).payload.system;
const topics = (question) => topicsFor([u(question)]);

test('an everyday question is sent the rules and nothing else', () => {
  const blocks = system([u('How much protein should I eat a day?')]);
  assert.equal(blocks.length, 2);
  assert.equal(blocks[0].text, CHAT_SYSTEM);
  assert.deepEqual(blocks[0].cache_control, { type: 'ephemeral' });
});

test('reference material follows the rules, ahead of what differs per user', () => {
  const blocks = system([u('Which Chinese herbs are used for poor sleep?')]);
  assert.equal(blocks.length, 3);
  assert.equal(blocks[0].text, CHAT_SYSTEM);
  assert.match(blocks[1].text, /^REFERENCE MATERIAL[\s\S]*TCM MASTER SYSTEM/);
  assert.deepEqual(blocks[1].cache_control, { type: 'ephemeral' });
  assert.match(blocks[2].text, /Name: Sam/);
});

test('each kind of question brings its own material', () => {
  assert.deepEqual(topics('Find me a yoga video creator'), ['catalog']);
  assert.deepEqual(topics('How should I periodize marathon training?'), ['training']);
  assert.deepEqual(topics('Which herbs help with stress?'), ['tcm']);
  assert.deepEqual(topics('Is there research showing creatine works?'), ['evidence']);
  assert.deepEqual(topics('I weigh 182 this morning'), ['progress']);
  assert.deepEqual(topics('Give me a quick chicken dinner'), []);
  assert.deepEqual(topicsFor([u('hi')], 'CITATIONS_ENABLED=YES'), ['evidence']);
});

test('only the exercise entries asked about are sent', () => {
  const notes = exerciseNotes('how do i do a romanian deadlift?');
  assert.match(notes, /ROMANIAN DEADLIFT \(BARBELL\)/);
  assert.doesNotMatch(notes, /BENCH PRESS|FOAM ROLL/);
  assert.ok(notes.split('\n\n').length <= 8);
  assert.equal(exerciseNotes('what should i eat before a run?'), '');
});

test('a short follow-up and a tool follow-up keep the same material', () => {
  const first = [u('Which herbs help with sleep?')];
  const later = [...first, { role: 'assistant', content: 'Suan Zao Ren is one.' }, u('tell me more about that')];
  assert.equal(referenceFor(later), referenceFor(first));
  const toolTurn = [...first,
    { role: 'assistant', content: [{ type: 'tool_use', id: 't1', name: 'search_recipes', input: {} }] },
    u([{ type: 'tool_result', tool_use_id: 't1', content: 'weight loss study video' }])];
  assert.equal(referenceFor(toolTurn), referenceFor(first), 'tool results do not choose the material');
});

test('what must always apply is in the rules, not in the optional material', () => {
  for (const need of [/EMERGENCY PROTOCOL/, /MEDICAL BOUNDARY/, /HERB-DRUG INTERACTION FLAGS/, /MEAL PLAN PAYWALL RULES/, /Never write a link/, /RPE/]) {
    assert.match(CHAT_SYSTEM, need);
  }
});

test('the rules stay short and do not point at material that is not there', () => {
  assert.ok(CHAT_SYSTEM.length < 45_000, `the always-sent rules are ${CHAT_SYSTEM.length} characters`);
  assert.doesNotMatch(CHAT_SYSTEM, /\[(ODS|PS|JS)-\d|Indexed Source Library/);
  const everything = referenceFor([u('herbs research video periodize weight deadlift')]);
  assert.doesNotMatch(everything, /\{[A-Z_]{3,}\}/, 'no unfilled placeholders');
});
