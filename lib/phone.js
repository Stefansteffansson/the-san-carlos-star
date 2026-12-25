// Calls and texts from the people in the story. Decides what each phone may see, and when.
//
// The moments that matter are kept as rows in found_clues, next to the found cards:
//   step:2   when chapter 2 began
//   to:k1    who got the secret, or who answered the call, with id k1
//   pause:1  when the host paused the game. pause:2 is when it went on, and so on
// A row can only be written once per game, so two phones can never both win.
import { DuplicateError } from './store.js';

const RING_MS = 30_000; // an unanswered call becomes a voicemail
const SHARE_AFTER = 180; // seconds until a secret is shown to everyone
export const isOnline = (player) => Date.now() - Date.parse(player.last_seen) < 45_000;

// The game's own clock, which stands still while the game is paused. Everything
// below is planned in that time, so nothing is lost or late after a pause.
function gameClock(marks) {
  const presses = marks.filter((m) => m.clue_id.startsWith('pause:'))
    .sort((a, b) => a.clue_id.slice(6) - b.clue_id.slice(6)).map((m) => Date.parse(m.created_at));
  const pauses = [];
  for (let i = 0; i < presses.length; i += 2) pauses.push([presses[i], presses[i + 1] ?? Infinity]);
  const played = (ms) => ms - pauses.reduce((sum, [from, to]) => sum + Math.max(0, Math.min(ms, to) - from), 0);
  return {
    played,
    // Back to the time on the wall. What was ringing when the pause began
    // moves to after the pause, so that it rings again.
    wall: (ms) => ms + pauses.reduce((sum, [from, to]) => sum + (to < Infinity && played(from) < ms + RING_MS ? to - from : 0), 0),
  };
}

const marksById = (marks) => new Map(marks.map((m) => [m.clue_id, m]));
const markTime = (mark, id, clock) => (mark.has(id) ? clock.played(Date.parse(mark.get(id).created_at)) : undefined);

// What is left when a chapter ends still arrives then, but without ringing.
function timing(story, mark, event, clock) {
  const later = story.steps.map((_, i) => (i > event.step ? markTime(mark, `step:${i}`, clock) : undefined)).filter(Boolean);
  const end = later.length ? Math.min(...later) : Infinity;
  const planned = (markTime(mark, `step:${event.step}`, clock) ?? end) + (event.after ?? 0) * 1000;
  const at = Math.min(planned, end);
  return { at, quiet: planned >= end, sharedAt: Math.min(end, at + (event.shareAfter ?? SHARE_AFTER) * 1000) };
}

// Is a phone ringing, or somebody listening to a call? Then the music goes down.
export function callNow({ story, game, marks }) {
  const mark = marksById(marks);
  const clock = gameClock(marks);
  const now = clock.played(Date.now());
  return (story.phone?.events ?? []).some((event) => {
    if (event.type !== 'call' || event.step !== game.step) return false;
    const { at, quiet } = timing(story, mark, event, clock);
    return !quiet && at <= now && now - at < 60_000;
  });
}

export async function phoneFeed({ store, story, game, player, players, marks }) {
  const { events = [], contacts = [] } = story.phone ?? {};
  if (!events.length) return [];
  const clock = gameClock(marks);
  const now = clock.played(Date.now());
  const mark = marksById(marks);

  async function write(id, playerId) {
    try {
      mark.set(id, await store.insert('found_clues', { game_id: game.id, clue_id: id, player_id: playerId }));
      return true;
    } catch (error) {
      if (error instanceof DuplicateError) return false;
      throw error;
    }
  }

  if (!mark.has(`step:${game.step}`) && !(await write(`step:${game.step}`, player.id))) {
    mark.set(`step:${game.step}`, { created_at: new Date().toISOString() }); // another phone wrote it just now
  }

  // A secret goes to someone who is here, and who has had the fewest so far.
  function choose() {
    const had = (p) => [...mark].filter(([id, m]) => id.startsWith('to:') && m.player_id === p.id).length;
    const here = players.filter((p) => p.id === player.id || isOnline(p));
    return here.reduce((best, p) => (had(p) < had(best) ? p : best));
  }

  const feed = [];
  for (const event of events) {
    if (event.step > game.step) continue;
    const { at, quiet, sharedAt } = timing(story, mark, event, clock);
    if (!(at <= now)) continue;
    const { characterId, name, role, image } = contacts.find((c) => c.id === event.from);
    const envelope = {
      id: event.id, type: event.type, from: { id: event.from, characterId, name, role, image }, at: new Date(clock.wall(at)).toISOString(), quiet,
    };
    const full = { ...envelope, text: event.text, voice: event.voice, messages: event.messages };
    const shared = now >= sharedAt;
    if (event.to === 'all') { feed.push(full); continue; }

    const id = `to:${event.id}`;
    if (event.to === 'one' && !mark.has(id) && !shared && !(await write(id, choose().id))) continue; // next time
    const owner = players.find((p) => p.id === mark.get(id)?.player_id);
    if (owner?.id === player.id) feed.push({ ...full, secret: !shared });
    else if (shared) feed.push({ ...full, at: new Date(clock.wall(sharedAt)).toISOString(), quiet: true, sharedBy: owner?.name });
    else if (event.to === 'first') {
      if (owner) feed.push({ ...envelope, takenBy: owner.name });
      else feed.push(now - at < RING_MS ? { ...envelope, open: true } : full);
    }
  }
  return feed;
}
