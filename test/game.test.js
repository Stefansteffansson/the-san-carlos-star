import test from 'node:test';
import assert from 'node:assert/strict';
import { createGame } from '../lib/game.js';
import { memoryStore } from '../lib/store.js';
import story from './story.js';
import * as realServices from '../lib/services.js';

const JPEG = Buffer.from([0xff, 0xd8, 0xff, 0xd9]).toString('base64');
const down = { askCharacter: async () => null, checkPhoto: async () => null, speak: async () => null, noirPhoto: async () => null, later: () => {} };

async function setup(services = down) {
  const handle = createGame({ store: memoryStore(), story, services, hostPin: 'pin' });
  const host = await handle({ action: 'create', pin: 'pin' });
  const join = (name) => handle({ action: 'join', code: host.code, name });
  return { handle, host, join };
}
const fails = (promise, code) => assert.rejects(promise, (e) => e.code === code);

test('ten players joining at once share clues, and only one finds each', async () => {
  const { handle, host, join } = await setup();
  const players = await Promise.all(Array.from({ length: 10 }, (_, i) => join(`Player ${i}`)));
  await handle({ action: 'setStep', ...host, step: 1 });
  const results = await Promise.all(players.map((p) => handle({ action: 'clue', ...p, clueCode: ' snow-1 ' })));
  assert.equal(results.filter((r) => r.found).length, 1);
  assert.equal(results.filter((r) => r.used).length, 9);
  const state = await handle({ action: 'state', ...players[9] });
  assert.equal(state.players.length, 10);
  assert.equal(state.clues.length, 2);
  assert.equal((await handle({ action: 'hostState', ...host })).clues.length, 2);
});

test('a right answer moves everyone on, and only one chapter', async () => {
  const { handle, host, join } = await setup();
  const [ada, bo] = [await join('Ada'), await join('Bo')];
  await handle({ action: 'setStep', ...host, step: 1 });
  assert.deepEqual(await handle({ action: 'answer', ...ada, step: 1, answer: 'blue' }), { correct: false, message: 'Nope' });
  const both = await Promise.all([ada, bo].map((p) => handle({ action: 'answer', ...p, step: 1, answer: ' dark-red!' })));
  assert.ok(both.every((r) => r.correct));
  assert.equal((await handle({ action: 'state', ...bo })).step, 2);
  assert.equal((await handle({ action: 'answer', ...bo, step: 2, answer: 'cat' })).message, 'WRONGCAT');
  await handle({ action: 'answer', ...bo, step: 2, answer: 'dog' });
  assert.equal((await handle({ action: 'state', ...ada })).gate, null);
});

test('hints are shared, come one at a time and stay behind', async () => {
  const { handle, host, join } = await setup();
  const ada = await join('Ada');
  await handle({ action: 'setStep', ...host, step: 1 });
  const gate = async () => (await handle({ action: 'hostState', ...host })).gate;
  assert.deepEqual([(await gate()).hints, (await gate()).hintsLeft], [[], 2]);
  await Promise.all([1, 2].map(() => handle({ action: 'hint', ...ada, step: 1, shown: 0 })));
  assert.deepEqual([(await gate()).hints, (await gate()).hintsLeft], [['HINT a'], 1]);
  await handle({ action: 'answer', ...ada, step: 1, answer: 'dark red' });
  assert.deepEqual((await gate()).hints, []);
});

test('cards wait for their chapter, and open evidence appears by itself', async () => {
  const { handle, host, join } = await setup();
  const ada = await join('Ada');
  let state = await handle({ action: 'state', ...ada });
  assert.deepEqual([state.clues.length, state.cardCount], [0, 0]);
  assert.deepEqual(await handle({ action: 'clue', ...ada, clueCode: 'snow 1' }), { found: true, saved: true });
  state = await handle({ action: 'state', ...ada });
  assert.deepEqual([state.clues.length, state.savedCards], [0, ['Ada']]);
  await handle({ action: 'setStep', ...host, step: 1 });
  state = await handle({ action: 'state', ...ada });
  assert.deepEqual([state.clues.map((c) => c.title), state.cardCount, state.savedCards], [['Card', 'Open'], 1, []]);
  assert.equal(state.clues.find((c) => c.title === 'Card').foundBy, 'Ada');
  assert.equal((await handle({ action: 'clue', ...ada, clueCode: '' })).found, false);
});

test('paper cards count in any order, and extra ones are saved', async (t) => {
  const card = (n, step) => ({ id: `c${n}`, step, code: `W${n}`, title: `T${n}`, text: `x${n}` });
  const cards = [card(1, 1), card(2, 1), card(3, 2), card(4, 2), card(5, 2), card(6, 2)];
  const begin = async () => {
    t.mock.timers.reset();
    t.mock.timers.enable({ apis: ['Date'], now: 1e12 });
    const handle = createGame({ store: memoryStore(), story: { ...story, clues: cards }, services: down, hostPin: 'pin' });
    const host = await handle({ action: 'create', pin: 'pin' });
    const ada = await handle({ action: 'join', code: host.code, name: 'Ada' });
    const wait = () => t.mock.timers.setTime(Date.now() + 1000);
    const titles = async () => (await handle({ action: 'state', ...ada })).clues.map((c) => c.title).join();
    return {
      titles,
      type: async (n) => { wait(); return handle({ action: 'clue', ...ada, clueCode: `w${n}` }); },
      go: async (step) => { wait(); await handle({ action: 'setStep', ...host, step }); return titles(); },
    };
  };
  let game = await begin();
  await game.go(1);
  assert.equal((await game.type(6)).title, 'T1');
  assert.deepEqual(await game.type(6), { found: false, used: true });
  assert.equal((await game.type(3)).title, 'T2');
  assert.deepEqual(await game.type(1), { found: true, saved: true });
  assert.equal(await game.titles(), 'T1,T2');
  assert.equal(await game.go(2), 'T1,T2,T3');
  for (const [word, title] of [[5, 'T4'], [2, 'T5'], [4, 'T6']]) assert.equal((await game.type(word)).title, title);
  assert.equal(await game.go(1), 'T1,T2');
  // Only one card in the first chapter: the next ones still give what the second needs.
  game = await begin();
  await game.go(1);
  assert.equal((await game.type(4)).title, 'T1');
  await game.go(2);
  for (const [word, title] of [[1, 'T3'], [2, 'T4'], [3, 'T5'], [6, 'T6'], [5, 'T2']]) assert.equal((await game.type(word)).title, title);
  assert.equal(await game.titles(), 'T1,T2,T3,T4,T5,T6');
});

test('a player can change name and photo during the game, but not take a name', async () => {
  const { handle, host, join } = await setup();
  const [ada, bo] = [await join('Ada'), await join('Bo')];
  await handle({ action: 'setStep', ...host, step: 1 });
  await handle({ action: 'clue', ...ada, clueCode: 'snow 1' });
  assert.deepEqual(await handle({ action: 'profile', ...ada, name: ' Ada  B ', image: JPEG }), { name: 'Ada B' });
  const state = await handle({ action: 'state', ...ada });
  assert.deepEqual([state.me, state.players.map((p) => p.name)], ['Ada B', ['Ada B', 'Bo']]);
  assert.ok(state.players[0].photo.endsWith(JPEG));
  assert.equal(state.clues.find((c) => c.title === 'Card').foundBy, 'Ada B');
  await handle({ action: 'profile', ...ada, name: 'ada b' }); // no new photo: the old one stays
  assert.ok((await handle({ action: 'state', ...ada })).players[0].photo.endsWith(JPEG));
  await fails(handle({ action: 'profile', ...bo, name: 'ADA B' }), 'name_taken');
  await fails(handle({ action: 'profile', ...bo, name: ' ' }), 'name_missing');
  await fails(handle({ action: 'profile', ...bo, name: 'Bo', image: 'AAAA' }), 'bad_photo');
  await fails(handle({ action: 'profile', ...bo, token: 'x', name: 'Bo' }), 'not_allowed');
});

test('answers fit without Swedish dots and rings, and with them', async () => {
  const { handle, host, join } = await setup();
  const ada = await join('Ada');
  await handle({ action: 'setStep', ...host, step: 1 });
  assert.equal((await handle({ action: 'answer', ...ada, step: 1, answer: 'd\u00e4rk red' })).correct, true);
});

test('players can join with a photo, and keep it when they return', async () => {
  const { handle, host } = await setup();
  const join = (more) => handle({ action: 'join', code: host.code, name: 'Ada', ...more });
  await fails(join({ image: 'AAAA' }), 'bad_photo');
  await join({ image: JPEG });
  const state = await handle({ action: 'state', ...(await join({ rejoin: true })) });
  assert.ok(state.players[0].photo.endsWith(JPEG));
});

test('neither players nor the host receive secrets', async () => {
  const { handle, host, join } = await setup();
  const ada = await join('Ada');
  const read = async () => JSON.stringify([await handle({ action: 'state', ...ada }), await handle({ action: 'hostState', ...host })]);
  const always = ['Snow-1', 'HIDDEN card', 'SECRET', 'CRITERIA', 'accept', 'Dark Red', 'Nope', 'WRONGCAT', 'HINT', 'hash', 'FUTURE two', 'FUTURE end'];
  for (const secret of [...always, 'FUTURE', 'HIDDEN']) assert.ok(!(await read()).includes(secret), secret);
  await handle({ action: 'setStep', ...host, step: 1 });
  for (const secret of always) assert.ok(!(await read()).includes(secret), secret);
});

test('a taken name needs confirmation, and then replaces the old phone', async () => {
  const { handle, host, join } = await setup();
  const old = await join('Ada');
  await fails(join(' ada '), 'name_taken');
  const again = await handle({ action: 'join', code: host.code, name: 'ada', rejoin: true });
  assert.equal(again.name, 'Ada');
  await fails(handle({ action: 'state', ...old }), 'not_allowed');
  assert.equal((await handle({ action: 'state', ...again })).players.length, 1);
});

test('only the host can run the game', async () => {
  const { handle, join, host } = await setup();
  await fails(handle({ action: 'create', pin: 'nope' }), 'wrong_pin');
  await fails(handle({ action: 'setStep', ...(await join('Ada')), step: 1 }), 'not_allowed');
  await fails(handle({ action: 'setStep', ...host, step: 9 }), 'unknown_item');
  await fails(handle({ action: 'constructor' }), 'unknown_action');
});

test('the game goes on when every live service is down', async () => {
  const { handle, host, join } = await setup();
  const ada = await join('Ada');
  const ask = () => handle({ action: 'ask', ...ada, characterId: 'elf', question: 'Who?' });
  const first = await ask();
  assert.equal(first.answer, 'one');
  assert.equal((await ask()).answer, 'two');
  assert.equal((await ask()).answer, 'one');
  assert.equal((await handle({ action: 'speak', ...ada, messageId: first.id })).audio, null);
  await fails(handle({ action: 'photo', ...ada, taskId: 'p1', image: JPEG }), 'unknown_item'); // not yet shown
  await handle({ action: 'setStep', ...host, step: 1 });
  assert.deepEqual(await handle({ action: 'photo', ...ada, taskId: 'p1', image: JPEG }), { approved: true, comment: 'Fine' });
});

test('live answers are used, and the host can overrule a photo check', async () => {
  const talks = [];
  const { handle, host, join } = await setup({
    ...down,
    askCharacter: async ({ history, now }) => { talks.push(now); return `live ${history.length}`; },
    checkPhoto: async () => ({ accepted: false, comment: 'Too blue' }),
    speak: async (text, voice) => Buffer.from(`${voice}:${text}`),
  });
  const ada = await join('Ada');
  const { id, answer } = await handle({ action: 'ask', ...ada, characterId: 'elf', question: 'Who?' });
  assert.equal(answer, 'live 0');
  const { audio } = await handle({ action: 'speak', ...ada, messageId: id });
  assert.equal(Buffer.from(audio, 'base64').toString(), 'v:live 0');
  const bo = await handle({ action: 'state', ...(await join('Bo')) });
  assert.deepEqual([bo.messages[0].by, bo.messages[0].answer], ['Ada', 'live 0']); // everyone hears the answers

  await handle({ action: 'setStep', ...host, step: 1 });
  await handle({ action: 'ask', ...ada, characterId: 'elf', question: 'And now?' });
  assert.deepEqual(talks, [undefined, 'SECRET talk']); // the characters know the chapter
  await fails(handle({ action: 'photo', ...ada, taskId: 'p1', image: 'AAAA' }), 'bad_photo');
  assert.equal((await handle({ action: 'photo', ...ada, taskId: 'p1', image: JPEG })).approved, false);
  const [photo] = (await handle({ action: 'hostState', ...host })).photos;
  await handle({ action: 'approvePhoto', ...host, photoId: photo.id });
  assert.equal((await handle({ action: 'state', ...ada })).photos[0].approved, true);
});

test('one player cannot flood the AI', async () => {
  const { handle, join } = await setup();
  const ada = await join('Ada');
  const ask = () => handle({ action: 'ask', ...ada, characterId: 'elf', question: 'Who?' });
  for (let i = 0; i < 8; i++) await ask();
  await fails(ask(), 'slow_down');
});

test('service replies are read, and errors turn into null', async (t) => {
  process.env.GEMINI_API_KEY = process.env.ELEVENLABS_API_KEY = 'test';
  t.after(() => { delete process.env.GEMINI_API_KEY; delete process.env.ELEVENLABS_API_KEY; });
  t.mock.method(console, 'error', () => {});
  const input = { character: story.characters[0], lang: 'en', playerName: 'Ada', history: [], question: 'Who?' };
  const answer = (text) => Response.json({ steps: [{ type: 'thought' }, { type: 'model_output', content: [{ type: 'text', text }] }] });
  let reply = () => answer('Ho ho');
  t.mock.method(globalThis, 'fetch', async () => reply());
  assert.equal(await realServices.askCharacter(input), 'Ho ho');
  reply = () => answer('{"accepted":true,"comment":"Nice"}');
  assert.deepEqual(await realServices.checkPhoto({ task: story.photoTasks[0], lang: 'en', base64: JPEG }), { accepted: true, comment: 'Nice' });
  for (const bad of [() => new Response('busy', { status: 503 }), () => { throw new Error('timeout'); }, () => answer('')]) {
    reply = bad;
    assert.equal(await realServices.askCharacter(input), null);
    assert.equal(await realServices.checkPhoto({ task: story.photoTasks[0], lang: 'en', base64: JPEG }), null);
  }
  t.mock.method(globalThis, 'fetch', async (_url, { body }) => (body.includes('gemini-helium') ? new Response('busy', { status: 503 }) : answer('Backup')));
  assert.equal(await realServices.askCharacter(input), 'Backup');
  t.mock.method(globalThis, 'fetch', async () => reply());
  reply = () => new Response('busy', { status: 429 });
  assert.equal(await realServices.speak('hi', 'v'), null);
});

const phoneOf = async (handle, player) => Object.fromEntries((await handle({ action: 'state', ...player })).phone.map((e) => [e.id, e]));
const at = (t, ms) => { t.mock.timers.enable({ apis: ['Date'], now: Date.now() + ms }); };

test('a secret goes to one phone, evenly, and is shared later', async (t) => {
  const { handle, host, join } = await setup();
  const all = [await join('Ada'), await join('Bo'), await join('Cy')];
  await handle({ action: 'setStep', ...host, step: 1 });
  await Promise.all(all.map((p) => handle({ action: 'state', ...p })));
  const phones = await Promise.all(all.map((p) => phoneOf(handle, p)));
  assert.ok(phones.every((p) => p.e1.messages.length === 2));
  assert.equal(phones.filter((p) => p.e2).length, 1);
  assert.equal(phones.filter((p) => p.e4).length, 1);
  assert.ok(!phones.some((p) => p.e2 && p.e4));
  assert.ok(!JSON.stringify(await handle({ action: 'hostState', ...host })).includes('WHISPER'));
  at(t, 61_000);
  const later = await Promise.all(all.map((p) => phoneOf(handle, p)));
  assert.ok(later.every((p) => p.e2.messages));
  assert.equal(later.filter((p) => p.e2.sharedBy).length, 2);
});

test('a call that rings everywhere goes to the first who answers', async (t) => {
  const { handle, host, join } = await setup();
  const all = [await join('Ada'), await join('Bo')];
  await handle({ action: 'setStep', ...host, step: 1 });
  assert.equal((await phoneOf(handle, all[0])).e3, undefined);
  at(t, 4_000);
  const ringing = await phoneOf(handle, all[1]);
  assert.ok(ringing.e3.open && !JSON.stringify(ringing).includes('CALLWORDS'));
  const calls = await Promise.all(all.map((p) => handle({ action: 'pickUp', ...p, eventId: 'e3' })));
  assert.equal(calls.filter((c) => c.text === 'CALLWORDS').length, 1);
  assert.equal(calls.filter((c) => c.takenBy).length, 1);
  await fails(handle({ action: 'pickUp', ...all[0], eventId: 'e5' }), 'unknown_item');
});

test('an unanswered call becomes a voicemail, and unsent ones arrive quietly when the chapter ends', async (t) => {
  const { handle, host, join } = await setup();
  const ada = await join('Ada');
  await handle({ action: 'setStep', ...host, step: 1 });
  await phoneOf(handle, ada);
  at(t, 34_000);
  const phone = await phoneOf(handle, ada);
  assert.equal(phone.e3.text, 'CALLWORDS');
  assert.equal(phone.e5, undefined);
  await handle({ action: 'setStep', ...host, step: 2 });
  const next = await phoneOf(handle, ada);
  assert.deepEqual([next.e5.quiet, next.e5.text, next.e6], [true, 'LATEWORDS', undefined]);
});

test('a pause stops the clock, and what was ringing rings again after it', async (t) => {
  const { handle, host, join } = await setup();
  const ada = await join('Ada');
  const paused = async (on) => {
    await handle({ action: 'pause', ...host, on });
    return (await handle({ action: 'state', ...ada })).paused;
  };
  await handle({ action: 'setStep', ...host, step: 1 });
  await phoneOf(handle, ada);
  at(t, 10_000); // e3 has been ringing for 7 seconds
  assert.ok((await phoneOf(handle, ada)).e3.open);
  assert.equal((await handle({ action: 'hostState', ...host })).callNow, true);
  assert.equal(await paused(true), true);
  await handle({ action: 'pause', ...host, on: true }); // pressed twice
  t.mock.timers.setTime(Date.now() + 3_600_000);
  assert.equal((await phoneOf(handle, ada)).e5, undefined);
  assert.equal((await handle({ action: 'hostState', ...host })).callNow, false);
  assert.equal(await paused(false), false);
  const { e3, e5 } = await phoneOf(handle, ada);
  assert.ok(e3.open && !e5);
  assert.ok(Date.now() - Date.parse(e3.at) < 10_000);
  t.mock.timers.setTime(Date.now() + 580_000);
  assert.equal((await phoneOf(handle, ada)).e5, undefined);
  t.mock.timers.setTime(Date.now() + 15_000);
  const late = (await phoneOf(handle, ada)).e5;
  assert.ok(late.text === 'LATEWORDS' && !late.quiet && Date.now() - Date.parse(late.at) < 10_000);
  await fails(handle({ action: 'pause', ...ada, on: true }), 'not_allowed');
});

test('a player gets back in with the code on the main screen, as the same player', async () => {
  const { handle, host, join } = await setup();
  const ada = await join('Ada');
  await join('Bo');
  const { back } = (await handle({ action: 'hostState', ...host })).players[0];
  assert.deepEqual(await handle({ action: 'comeBack', code: host.code, back, token: ada.token }), ada);
  const again = await handle({ action: 'comeBack', code: host.code, back });
  assert.equal(again.name, 'Ada');
  assert.equal((await handle({ action: 'state', ...again })).players.length, 2);
  await fails(handle({ action: 'state', ...ada }), 'not_allowed');
  await fails(handle({ action: 'comeBack', code: host.code, back: 'x' }), 'not_allowed');
  assert.ok(!JSON.stringify(await handle({ action: 'state', ...again })).includes(back));
});

test('the main screen can open a running game again with the PIN', async () => {
  const { handle, host, join } = await setup();
  await join('Ada');
  await fails(handle({ action: 'games', pin: 'no' }), 'wrong_pin');
  await fails(handle({ action: 'openGame', pin: 'no', code: host.code }), 'wrong_pin');
  const { games } = await handle({ action: 'games', pin: 'pin' });
  assert.deepEqual([games[0].code, games[0].players], [host.code, ['Ada']]);
  assert.deepEqual(await handle({ action: 'openGame', pin: 'pin', code: host.code }), host);
});

test('the main screen can answer and ask for a hint', async () => {
  const { handle, host, join } = await setup();
  const ada = await join('Ada');
  await handle({ action: 'setStep', ...host, step: 1 });
  await handle({ action: 'hint', ...host, host: true, step: 1, shown: 0 });
  assert.deepEqual((await handle({ action: 'state', ...ada })).gate.hints, ['HINT a']);
  assert.equal((await handle({ action: 'answer', ...host, host: true, step: 1, answer: 'no' })).correct, false);
  assert.equal((await handle({ action: 'answer', ...host, host: true, step: 1, answer: 'dark red' })).correct, true);
  assert.equal((await handle({ action: 'state', ...ada })).step, 2);
  await fails(handle({ action: 'answer', ...ada, host: true, step: 2, answer: 'dog' }), 'not_allowed');
});

test('photos get a noir version, the check sees the original, and the host can switch it', async () => {
  const work = [];
  const checked = [];
  let answer = Buffer.from([0xff, 0xd8, 1]);
  const { handle, host } = await setup({
    ...down,
    later: (promise) => work.push(promise),
    noirPhoto: async () => { await new Promise((r) => setTimeout(r, 20)); return answer; },
    checkPhoto: async ({ base64 }) => { checked.push(base64); return { accepted: true, comment: 'Ok' }; },
  });
  const see = () => handle({ action: 'hostState', ...host });
  const ada = await handle({ action: 'join', code: host.code, name: 'Ada', image: JPEG });
  if (!(await see()).noir) await handle({ action: 'noir', ...host, on: true });
  await Promise.all([1, 2].map(() => handle({ action: 'noir', ...host, on: true }))); // already on
  assert.equal((await see()).noir, true);

  const again = await handle({ action: 'join', code: host.code, name: 'Ada', image: JPEG, rejoin: true });
  assert.equal((await see()).players[0].filter, true);
  await Promise.all(work);
  const styled = (await see()).players[0];
  assert.equal(styled.filter, false);
  assert.ok(styled.photo.endsWith(answer.toString('base64')));

  await handle({ action: 'setStep', ...host, step: 1 });
  answer = null; // Gemini is down
  await handle({ action: 'photo', ...again, taskId: 'p1', image: JPEG });
  await Promise.all(work);
  assert.deepEqual(checked, [JPEG]);
  const [taken] = (await see()).photos;
  assert.ok(taken.filter && taken.url.endsWith(JPEG));

  await handle({ action: 'noir', ...host, on: false });
  const off = await see();
  assert.ok(off.players[0].photo.endsWith(JPEG));
  assert.deepEqual([off.noir, off.players[0].filter, off.photos[0].filter], [false, false, false]);
  await fails(handle({ action: 'noir', ...ada, on: true }), 'not_allowed');
});

test('the main screen starts the next game without the PIN, and nobody else can', async () => {
  const { handle, host, join } = await setup();
  const ada = await join('Ada');
  await handle({ action: 'setStep', ...host, step: 2 });
  const next = await handle({ action: 'create', ...host });
  assert.notEqual(next.code, host.code);
  const state = await handle({ action: 'hostState', ...next });
  assert.deepEqual([state.step, state.players], [0, []]);
  const old = await handle({ action: 'state', ...ada });
  assert.deepEqual([old.step, old.over, state.over], [2, true, false]);
  await handle({ action: 'openGame', pin: 'pin', code: host.code }); // pressed by mistake
  assert.equal((await handle({ action: 'state', ...ada })).over, false);
  await fails(handle({ action: 'create', ...ada }), 'not_allowed');
});

test('wrong PINs are limited per address, and never stop a running game', async () => {
  const { handle, host } = await setup();
  for (let i = 0; i < 5; i++) await fails(handle({ action: 'games', pin: `no${i}` }, 'a'), 'wrong_pin');
  await fails(handle({ action: 'games', pin: 'pin' }, 'a'), 'slow_down');
  assert.equal((await handle({ action: 'games', pin: 'pin' }, 'b')).games.length, 1);
  assert.equal((await handle({ action: 'hostState', ...host }, 'a')).step, 0);
  assert.ok((await handle({ action: 'create', ...host }, 'a')).code);
});

test('deleting a game needs the PIN and leaves the other games alone', async () => {
  const { handle, host, join } = await setup();
  const ada = await join('Ada');
  const other = await handle({ action: 'create', pin: 'pin' });
  await handle({ action: 'join', code: other.code, name: 'Bo' });
  await fails(handle({ action: 'deleteGame', pin: 'no', code: host.code }), 'wrong_pin');
  await fails(handle({ action: 'deleteGame', ...host }), 'wrong_pin');
  await handle({ action: 'deleteGame', pin: 'pin', code: host.code });
  await fails(handle({ action: 'state', ...ada }), 'no_such_game');
  await fails(handle({ action: 'hostState', ...host }), 'no_such_game');
  const { games } = await handle({ action: 'games', pin: 'pin' });
  assert.deepEqual(games.map((g) => [g.code, g.players]), [[other.code, ['Bo']]]);
});

test('the name on the door plate names a game, and is used once', async () => {
  const { handle } = await setup();
  await fails(handle({ action: 'create', pin: 'no', name: 'Frost' }), 'wrong_pin');
  await fails(handle({ action: 'create', pin: 'pin', name: '  ' }), 'name_missing');
  const first = await handle({ action: 'create', pin: 'pin', name: ' Frost  & Ek ' });
  assert.equal(first.name, 'Frost & Ek');
  assert.equal((await handle({ action: 'hostState', ...first })).step, 0);
  await fails(handle({ action: 'create', pin: 'pin', name: 'FROST & EK' }), 'door_taken');
  const next = await handle({ action: 'create', code: first.code, token: first.token });
  const third = await handle({ action: 'create', code: next.code, token: next.token });
  assert.deepEqual([next.name, third.name], ['Frost & Ek 2', 'Frost & Ek 3']);
  assert.deepEqual(await handle({ action: 'openGame', pin: 'pin', code: first.code }), first);
  const names = (await handle({ action: 'games', pin: 'pin' })).games.map((g) => g.name);
  for (const name of ['Frost & Ek', 'Frost & Ek 2', 'Frost & Ek 3', null]) assert.ok(names.includes(name), name);
  await fails(handle({ action: 'hostState', code: first.code, token: 'x' }), 'not_allowed');
});
