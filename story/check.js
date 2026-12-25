// Checks that the story is complete and can be solved. SPOILERS inside.
// Run: node story/check.js   It prints no spoilers.
import { existsSync } from 'node:fs';
import story from './game.js';
import phone from './phone.js';

const problems = [];
const need = (ok, text) => { if (!ok) problems.push(text); };
const plain = (s) => String(s).toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

story.steps.forEach((s, i) => {
  need(s.title && s.text, `step ${i}: title or text missing`);
  const middle = i > 0 && i < story.steps.length - 1;
  need(middle === Boolean(s.gate), `step ${i}: gate should ${middle ? '' : 'not '}exist`);
  if (!s.gate) return;
  need(s.gate.hints.length === 3, `step ${i}: needs three hints`);
  need(s.gate.accept.every((a) => plain(a)), `step ${i}: empty answer`);
  if (s.gate.type === 'choice') {
    const ids = s.gate.options.map((o) => o.id);
    need(s.gate.accept.every((a) => ids.includes(a)), `step ${i}: answer is not an option`);
    need(ids.every((id) => s.gate.accept.includes(id) || s.gate.wrong[id]), `step ${i}: reply missing`);
  }
});

const codes = story.clues.filter((c) => c.code).map((c) => c.code);
need(new Set(codes).size === codes.length, 'two cards share a code');
for (const list of [story.clues, story.characters, story.photoTasks]) {
  need(new Set(list.map((x) => x.id)).size === list.length, 'duplicate id');
  need(list.every((x) => story.steps[x.step]), 'unknown step');
}

// The deduction: exactly one person must remain, and must match the answer.
const people = {
  alma: { alibi: false, cold: true, master: false },
  bruno: { alibi: true, cold: false, master: false },
  greta: { alibi: true, cold: false, master: true }, // alibi: the snow
  odette: { alibi: false, cold: true, master: true },
  pip: { alibi: true, cold: false, master: true },
  viktor: { alibi: false, cold: true, master: false },
};
const left = Object.keys(people).filter((p) => !people[p].alibi && people[p].cold && people[p].master);
const who = story.steps.find((s) => s.gate?.type === 'choice').gate;
need(left.length === 1 && who.accept.length === 1 && who.accept[0] === left[0], 'deduction does not match the answer');
const count = (f) => Object.values(people).filter(f).length;
const wheels = `${2}${1}${4}${count((p) => p.cold)}`;
need(story.steps[3].gate.accept.includes(wheels), 'cabinet code does not match the cards');
const letter = story.clues.find((c) => c.id === 'e8').text.split('\n').filter(Boolean).map((l) => l[0]).join('');
need(story.steps[5].gate.accept.some((a) => plain(a) === plain(letter)), 'letter does not match the answer');
for (const c of story.characters) {
  need(!/\b(thief is|you took the star|you stole)\b/i.test(c.persona.split('YOU: ')[1]), `${c.id}: persona gives too much away`);
}

// The phones: complete, inside the right chapter, and never a full answer.
const contacts = new Map(phone.contacts.map((c) => [c.id, c]));
need(new Set(phone.events.map((e) => e.id)).size === phone.events.length, 'phone: duplicate id');
for (const c of phone.contacts) need(!c.characterId || story.characters.some((x) => x.id === c.characterId), `phone ${c.id}: unknown character`);
for (const e of phone.events) {
  need(contacts.has(e.from) && story.steps[e.step] && e.after > 0, `phone ${e.id}: bad sender, step or time`);
  need(['all', 'one', 'first'].includes(e.to), `phone ${e.id}: bad receiver`);
  need(e.type === 'call' ? e.voice && e.text : e.type === 'text' && e.messages?.every((m) => m.text), `phone ${e.id}: incomplete`);
  const said = plain(JSON.stringify([e.text, e.messages]));
  const { gate } = story.steps[e.step];
  if (gate?.type === 'text') need(!gate.accept.some((a) => plain(a).length > 3 && said.includes(plain(a))), `phone ${e.id}: contains the answer`);
  // Nothing about a later chapter: the unknown sender signs only after the reveal.
  if (e.from === 'unknown' && e.step < 5) need(!/odette/i.test(JSON.stringify(e)), `phone ${e.id}: names the sender`);
}

const files = new Set();
JSON.stringify([story, phone], (k, v) => {
  if (typeof v === 'string' && /^(images|audio)\/story\//.test(v)) files.add(v);
  return v;
});
const missing = [...files].filter((f) => !existsSync(new URL(`../public/${f}`, import.meta.url)));

console.log(problems.length ? `PROBLEMS:\n- ${problems.join('\n- ')}` : 'Story OK: complete, and exactly one solution.');
console.log(`Media: ${files.size - missing.length} of ${files.size} files ready.${missing.length ? ` Missing: ${missing.join(', ')}` : ''}`);
process.exitCode = problems.length ? 1 : 0;
