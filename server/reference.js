// Picks the reference material a question needs, so the coach is not sent all of it every time. Matching is on words:
// cheap and predictable. A miss is not serious, because the rules that are always sent (including safety) still apply
// and the model knows the subject; it just answers without the app's own notes.
import catalog from './reference/catalog.js';
import training from './reference/training.js';
import exercises from './reference/exercises.js';
import tcm from './reference/tcm.js';
import evidence from './reference/evidence.js';
import progress from './reference/progress.js';

const TOPICS = [
  // Order is fixed so that the same topics always produce the same text, which the cache can reuse.
  ['catalog', catalog, /\b(videos?|youtube|creators?|channels?|instructors?|trainers?|follow[- ]?along|class(es)?|programm?es?|pilates|yoga|hiit|dance|barre|cycling|box(ing)?|kickbox\w*|zumba|tai chi|calisthenics|prenatal|postnatal|pregnan\w*)\b/],
  ['training', training, /\b(periodi[sz]\w*|mesocycle|macrocycle|opt( model)?|deload\w*|1 ?rm|one[- ]rep max|vo2 ?max|lactate|triathlon|marathons?|[0-9]+ ?k\b|running plan|training (plan|zones?|load|split)|nasm|cpt|pes|plyometric\w*|contrast|overload|acwr|programming|rpe|zone ?[1-5])/],
  ['tcm', tcm, /\b(tcm|chinese medicine|acupunct\w*|acupressure|herbs?|herbal|qi|yin|yang|meridians?|ginseng|astragalus|rehmannia|berberine|adaptogens?|pinyin|damp[- ]heat|blood stasis)\b/],
  ['evidence', evidence, /\b(stud(y|ies)|research|evidence|sources?|cite|citations?|proof|prove[nd]?|pubmed|links?|science|scientific|meta[- ]analys\w*)\b/],
  ['progress', progress, /\b(weigh\w*|scales?|plateau\w*|stall\w*|progress\w*|trends?|macros?|calories?|los(t|ing)|gain(ed|ing)?|tracking|logg?(ed|ing)?|this (week|month))\b/],
];

// Exercise notes are long, so only the entries for the movement asked about are sent.
const MOVEMENTS = [
  /deadlift/, /squat/, /push[- ]?ups?/, /bench( press)?|chest press/, /pull[- ]?ups?|chin[- ]?ups?/, /\brows?\b/,
  /\bfly\b|\bflye?s\b|crossover/, /plank/, /crunch/, /cobra/, /leg curl|hamstring curl/, /leg press/, /calf|calves/,
  /bicep|curls?\b/, /foam[- ]?roll/, /stretch/, /balance/, /burpee/,
];
const MAX_ENTRIES = 8;
const entries = exercises.split(/\n\s*\n/).map((t) => t.trim())
  .filter((t) => t && !/^[━═─]/.test(t))
  .map((text) => ({ name: text.split('\n')[0].toLowerCase(), text }));

export function exerciseNotes(text) {
  const asked = MOVEMENTS.filter((m) => m.test(text));
  if (!asked.length) return '';
  const found = entries.filter((e) => asked.some((m) => m.test(e.name)));
  // Entries whose full name appears in the question go first.
  found.sort((a, b) => Number(text.includes(b.name.split(' (')[0])) - Number(text.includes(a.name.split(' (')[0])));
  return found.slice(0, MAX_ENTRIES).map((e) => e.text).join('\n\n');
}

// What the person has written lately, so a short "tell me more" keeps the material from the question before.
function recentText(messages) {
  return messages
    .filter((m) => m.role === 'user' && (typeof m.content === 'string' || !m.content.some((b) => b.type === 'tool_result')))
    .slice(-3)
    .map((m) => (typeof m.content === 'string' ? m.content : m.content.filter((b) => b.type === 'text').map((b) => b.text).join(' ')))
    .join(' \n ')
    .toLowerCase();
}

export function topicsFor(messages, planStatus = '') {
  const text = recentText(messages);
  const cited = /CITATIONS_ENABLED=YES/.test(planStatus);
  const names = TOPICS.filter(([name, , words]) => words.test(text) || (name === 'evidence' && cited)).map(([name]) => name);
  if (exerciseNotes(text)) names.push('exercises');
  return names;
}

export function referenceFor(messages, planStatus) {
  const names = topicsFor(messages, planStatus);
  if (!names.length) return '';
  const parts = TOPICS.filter(([name]) => names.includes(name)).map(([, material]) => material);
  if (names.includes('exercises')) parts.push(`EXERCISE NOTES\n\n${exerciseNotes(recentText(messages))}`);
  return `REFERENCE MATERIAL FOR THIS QUESTION (use what is relevant; it does not change the rules above)\n\n${parts.join('\n\n')}`;
}
