// Plays the whole story through the real game code, without live services.
// Run: node story/play.js   It prints no spoilers.
import assert from 'node:assert/strict';
process.env.LOCAL_MEMORY = '1';
process.env.HOST_PIN = 'test';
const { createEndpoint } = await import('../lib/endpoint.js');
const { default: story } = await import('./game.js');
const endpoint = createEndpoint(story);
const send = async (body) => {
  const res = await endpoint(new Request('https://game.test/api/game', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) }));
  const data = await res.json();
  assert.equal(res.status, 200, JSON.stringify(data));
  return data;
};
const host = await send({ action: 'create', pin: 'test' });
const me = await send({ action: 'join', code: host.code, name: 'Tester' });
const as = { code: host.code, token: me.token };
const start = await send({ action: 'state', ...as });
assert(!JSON.stringify(start).includes(story.steps[1].text), 'later chapter leaked');
await send({ action: 'setStep', ...host, step: 1 });
for (let step = 1; step < story.steps.length; step++) {
  const { gate } = story.steps[step];
  for (const c of story.clues.filter((x) => x.code && x.step === step)) {
    assert((await send({ action: 'clue', ...as, clueCode: c.code.toLowerCase() })).found, 'card failed');
  }
  const state = JSON.stringify(await send({ action: 'state', ...as }));
  const hosted = JSON.stringify(await send({ action: 'hostState', ...host }));
  for (const seen of [state, hosted]) {
    assert(!seen.includes('"accept"') && !seen.includes('persona') && !story.steps.some((s) => s.talk && seen.includes(s.talk.slice(5, 60))), `chapter ${step}: secrets sent to a phone`);
    if (gate) assert(!seen.includes(JSON.stringify(gate.hints[2]).slice(1, -1)), `chapter ${step}: hint leaked`);
    for (const later of story.steps.slice(step + 1)) assert(!seen.includes(JSON.stringify(later.text).slice(1, -1)), `chapter ${step}: later chapter leaked`);
  }
  if (!gate) break;
  assert.equal((await send({ action: 'answer', ...as, step, answer: gate.type === 'choice' ? 'alma' : 'nonsense' })).correct, false);
  assert.equal((await send({ action: 'answer', ...as, step, answer: gate.accept.at(-1) })).correct, true);
}

// The paper cards can be found in any order: every order must give the clues
// that a chapter needs, and extra cards must wait for the chapter that uses them.
const words = story.clues.filter((c) => c.code).map((c) => c.code);
const needed = (step) => story.clues.filter((c) => c.code && c.step <= step).map((c) => c.id).sort();
const orders = [[...words].reverse(), [3, 0, 5, 1, 4, 2].map((i) => words[i]), [2, 3, 4, 5, 0, 1].map((i) => words[i])];
for (const order of orders) {
  for (const early of [0, 1, 2, 3, 6]) { // how many are found in chapter 1
    const h = await send({ action: 'create', pin: 'test' });
    const p = { code: h.code, token: (await send({ action: 'join', code: h.code, name: 'Tester' })).token };
    const opened = async () => {
      const s = await send({ action: 'state', ...p });
      return { ids: s.clues.filter((c) => c.foundBy).map((c) => c.id).sort(), saved: s.savedCards.length };
    };
    const type = (word) => send({ action: 'clue', ...p, clueCode: word });
    await send({ action: 'setStep', ...h, step: 1 });
    await opened();
    for (const word of order.slice(0, early)) assert((await type(word)).found, 'card refused');
    let now = await opened();
    assert.equal(now.ids.length, Math.min(early, needed(1).length), 'wrong number of clues in chapter 1');
    assert.equal(now.saved, Math.max(0, early - needed(1).length), 'extra cards not saved');
    if (early) assert((await type(order[0])).used, 'a card counted twice');
    for (const step of [2, 3]) { await send({ action: 'setStep', ...h, step }); await opened(); }
    for (const word of order.slice(early)) assert((await type(word)).found, 'card refused in chapter 3');
    now = await opened();
    assert.deepEqual(now, { ids: needed(3), saved: 0 }, 'six cards must give all six clues');
  }
}
console.log('Played from start to finish: OK, and no secrets were sent to the phones. The cards work in any order.');
process.exit(0);
