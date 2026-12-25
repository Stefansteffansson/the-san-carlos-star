// The rules of the game. Every request from a phone ends up in handle().
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { callNow, isOnline, phoneFeed } from './phone.js';
import { DuplicateError } from './store.js';

export class GameError extends Error {
  constructor(code, status = 400) {
    super(code);
    this.code = code;
    this.status = status;
  }
}

const CODE_LETTERS = 'BCDFGHJKLMNPQRSTVWXZ'; // no vowels, so no accidental words
const MAX_PHOTO_BYTES = 3_000_000;
const NOIR_FROM_START = true; // the host can switch it during the game
const MAX_PER_MINUTE = 8; // AI requests per player
const MAX_PER_GAME = 1500; // AI requests per game, so that costs stay small

const WRONG_PINS = 5; // per minute from one address, so that a short PIN cannot be guessed quickly

const hash = (text) => createHash('sha256').update(text).digest('hex');
const sameHash = (a, b) => timingSafeEqual(Buffer.from(a), Buffer.from(b));
const newToken = () => randomBytes(24).toString('base64url');
const newCode = () => Array.from({ length: 5 }, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)]).join('');
const pick = (item, keys) => Object.fromEntries(keys.filter((k) => item[k] != null).map((k) => [k, item[k]]));
// Ignores case, spaces and punctuation.
// Capitals, spaces and accents do not matter, so KÖK and kok are the same.
const normal = (value) => String(value ?? '').normalize('NFD').toUpperCase().replace(/[^\p{L}\p{N}]/gu, '');

export function createGame({ store, story, services, hostPin, secret = hostPin }) {
  // Keys that the server can work out again. So the host can open a game on
  // another computer, and the main screen can show a way back in for a player.
  // They come from a long secret, because a PIN can be short.
  const derive = (text) => createHmac('sha256', secret).update(text).digest('base64url');
  const hostToken = (code) => derive(`host:${code}`);
  const backKey = (player) => derive(`back:${player.id}`);

  // Only for the PIN: a main screen that is already in a game is never stopped.
  const wrongPins = new Map(); // address -> times of the latest wrong PINs
  function checkPin(pin, address) {
    if (!hostPin) throw new GameError('not_configured', 503);
    const recent = (wrongPins.get(address) ?? []).filter((at) => Date.now() - at < 60_000);
    if (recent.length >= WRONG_PINS) throw new GameError('slow_down', 429);
    if (sameHash(hash(String(pin)), hash(hostPin))) return;
    if (wrongPins.size > 1000) wrongPins.clear();
    wrongPins.set(address, [...recent, Date.now()]);
    throw new GameError('wrong_pin', 401);
  }

  async function findGame(code) {
    const [game] = await store.select('games', { code: normal(code) });
    if (!game) throw new GameError('no_such_game', 404);
    return game;
  }

  // The name on the door plate names a game. It stands after the hash in the
  // same column, so the database needs no column for it.
  const hostHash = (code, name) => [hash(hostToken(code)), name].filter(Boolean).join(' ');
  const gameName = (game) => game.host_hash.split(' ').slice(1).join(' ') || null;
  const usedNames = async () => new Set((await store.select('games', {})).map((g) => normal(gameName(g))));
  async function nextName(name) { // the same door again: Frost, Frost 2, Frost 3
    if (!name) return null;
    const used = await usedNames();
    const door = name.replace(/ \d+$/, '');
    for (let n = 2; ; n++) if (!used.has(normal(`${door} ${n}`))) return `${door} ${n}`;
  }

  async function asHost({ code, token }) {
    const game = await findGame(code);
    if (!sameHash(hash(String(token)), game.host_hash.split(' ')[0])) throw new GameError('not_allowed', 401);
    return game;
  }

  async function asPlayer({ code, token }) {
    const game = await findGame(code);
    const [player] = await store.select('players', { game_id: game.id, token_hash: hash(String(token)) });
    if (!player) throw new GameError('not_allowed', 401);
    return { game, player };
  }

  const asEither = async (input) => (input.host ? asHost(input) : (await asPlayer(input)).game);

  function find(list, id) {
    const item = list.find((x) => x.id === id);
    if (!item) throw new GameError('unknown_item');
    return item;
  }

  async function limitUse(table, game, player) {
    const since = new Date(Date.now() - 60_000).toISOString();
    const [recent, all] = await Promise.all([
      store.count(table, { player_id: player.id }, since),
      store.count(table, { game_id: game.id }),
    ]);
    if (recent >= MAX_PER_MINUTE || all >= MAX_PER_GAME) throw new GameError('slow_down', 429);
  }

  function readJpeg(image) {
    const base64 = String(image ?? '');
    const bytes = Buffer.from(base64, 'base64');
    if (bytes[0] !== 0xff || bytes[1] !== 0xd8 || bytes.length > MAX_PHOTO_BYTES) throw new GameError('bad_photo');
    return { base64, bytes };
  }

  function cleanName(name, length = 24) {
    const clean = String(name ?? '').replace(/\s+/g, ' ').trim().slice(0, length);
    if (!clean) throw new GameError('name_missing');
    return clean;
  }

  const savePhoto = (game, bytes) => store.savePhoto(`${game.id}/${newToken()}.jpg`, bytes);

  // The host's switches. Each `<name>:<n>` mark in found_clues is one press.
  const presses = (marks, name) => marks.filter((m) => m.clue_id.startsWith(`${name}:`)).length;
  const switched = (marks, name) => presses(marks, name) % 2 === 1;
  async function press(game, name, wanted) {
    const [players, marks] = await loadPeople(game);
    if (!players.length || switched(marks, name) === wanted) return;
    try {
      await store.insert('found_clues', { game_id: game.id, clue_id: `${name}:${presses(marks, name) + 1}`, player_id: players[0].id });
    } catch (error) {
      if (!(error instanceof DuplicateError)) throw error; // pressed twice
    }
  }

  // The noir look. A row keeps the address of the original photo and, after a
  // space, the address of Gemini's version when that is ready. Until then, or
  // if Gemini fails, the pages show the original through a black-and-white filter.
  const noirOn = (marks) => switched(marks, 'noir') !== NOIR_FROM_START;
  const look = (urls, on) => {
    const [original, noir] = (urls ?? '').split(' ');
    return { url: (on && noir) || original || null, filter: on && Boolean(original) && !noir };
  };
  async function makeNoir(game, table, id, column, url, base64) {
    try {
      if (!noirOn(await store.select('found_clues', { game_id: game.id }))) return;
      const bytes = await services.noirPhoto({ base64, portrait: table === 'players' });
      // Only if the player has not changed the photo meanwhile.
      if (bytes) await store.update(table, { id, [column]: url }, { [column]: `${url} ${await savePhoto(game, bytes)}` });
    } catch (error) {
      console.error('Noir photo failed:', error.message);
    }
  }

  // Moves on from the given step only, so that two phones answering at the
  // same moment cannot skip a chapter.
  const leaveStep = (game, step) => store.update('games', { id: game.id, step }, { step: step + 1, hints: 0 });

  const loadPeople = (game) => Promise.all([
    store.select('players', { game_id: game.id }),
    store.select('found_clues', { game_id: game.id }),
  ]);

  // Which clue each found paper card gives: { clue id: player id }. The cards may
  // be found in any order, because the word only says that one more card is found.
  // It gives the first free clue of the chapter it was found in, then of the
  // chapters before, then of those to come. Rows never change, so neither does this.
  function dealCards(marks) {
    const time = (m) => Date.parse(m.created_at);
    const free = story.clues.filter((c) => c.code);
    const cards = new Set(free.map((c) => c.id));
    const begun = marks.filter((m) => m.clue_id.startsWith('step:'));
    const dealt = [];
    for (const m of marks.filter((x) => cards.has(x.clue_id)).sort((a, b) => time(a) - time(b) || (a.clue_id < b.clue_id ? -1 : 1))) {
      const chapter = Math.max(0, ...begun.filter((b) => time(b) <= time(m)).map((b) => Number(b.clue_id.slice(5))));
      const open = free.filter((c) => (c.step ?? 0) <= chapter);
      const latest = Math.max(...open.map((c) => c.step ?? 0));
      const clue = open.find((c) => (c.step ?? 0) === latest) ?? free[0];
      free.splice(free.indexOf(clue), 1);
      dealt.push({ card: m.clue_id, clue, playerId: m.player_id });
    }
    return dealt;
  }

  async function sharedState(game, [players, found]) {
    const [photos, messages] = await Promise.all([
      store.select('photos', { game_id: game.id }, { limit: 200 }),
      store.select('messages', { game_id: game.id }, { limit: 300 }),
    ]);
    const names = Object.fromEntries(players.map((p) => [p.id, p.name]));
    const dealt = dealCards(found);
    const finder = Object.fromEntries(dealt.map((d) => [d.clue.id, names[d.playerId]]));
    const step = story.steps[game.step];
    const hints = step.gate?.hints ?? [];
    const open = story.clues.filter((c) => (c.step ?? 0) <= game.step);
    const noir = noirOn(found);
    return {
      noir,
      over: switched(found, 'over'),
      paused: switched(found, 'pause'),
      code: game.code,
      title: story.title,
      lang: story.lang,
      step: game.step,
      lastStep: story.steps.length - 1,
      chapter: pick(step, ['title', 'text', 'image', 'greeting', 'video', 'voice', 'music']),
      gate: step.gate ? {
        question: step.gate.question,
        type: step.gate.type,
        options: step.gate.options?.map((o) => pick(o, ['id', 'label', 'image'])),
        hints: hints.slice(0, game.hints),
        hintsLeft: Math.max(0, hints.length - game.hints),
      } : null,
      cardCount: open.filter((c) => c.code).length,
      savedCards: dealt.filter((d) => !open.includes(d.clue)).map((d) => names[d.playerId]), // who found them
      clues: open
        .filter((c) => !c.code || finder[c.id])
        .map((c) => ({ ...pick(c, ['id', 'title', 'text', 'image', 'voice']), foundBy: finder[c.id] ?? null })),
      sounds: { ...story.sounds, ...story.phone?.sounds },
      suspectBoard: Boolean(story.suspectBoard),
      players: players.map((p) => {
        const { url, filter } = look(p.photo_url, noir);
        return { name: p.name, photo: url, filter, online: isOnline(p) };
      }),
      photoTasks: story.photoTasks
        .filter((t) => t.step <= game.step)
        .map((t) => pick(t, ['id', 'title', 'text'])),
      photos: photos.map((p) => ({
        id: p.id, taskId: p.task_id, ...look(p.url, noir), approved: p.approved, comment: p.comment, by: names[p.player_id],
      })),
      characters: story.characters
        .filter((c) => (c.step ?? 0) <= game.step)
        .map((c) => pick(c, ['id', 'name', 'role', 'intro', 'image', 'introVoice'])),
      messages: messages.map((m) => ({
        id: m.id, characterId: m.character_id, by: names[m.player_id], question: m.question, answer: m.answer, at: m.created_at,
      })),
    };
  }

  const actions = {
    // The main screen of a running game may start the next one without the PIN.
    async create({ pin, name: wanted, code: oldCode, token }, address) {
      const old = token && await asHost({ code: oldCode, token });
      if (!old) checkPin(pin, address);
      const name = old ? await nextName(gameName(old)) : wanted != null ? cleanName(wanted, 30) : null;
      if (!old && name && (await usedNames()).has(normal(name))) throw new GameError('door_taken', 409);
      for (let attempt = 0; attempt < 5; attempt++) {
        try {
          const code = newCode();
          await store.insert('games', { code, host_hash: hostHash(code, name), step: 0, hints: 0 });
          if (old) await press(old, 'over', true); // its phones ask for the new QR code
          return { code, token: hostToken(code), ...(name && { name }) };
        } catch (error) {
          if (!(error instanceof DuplicateError)) throw error;
        }
      }
      throw new GameError('try_again', 503);
    },

    // The latest games, for a main screen that has lost its own.
    async games({ pin }, address) {
      checkPin(pin, address);
      const games = await store.select('games', {}, { limit: 50 });
      return {
        games: await Promise.all(games.reverse().map(async (game) => ({
          code: game.code,
          name: gameName(game),
          startedAt: game.created_at,
          chapter: story.steps[game.step]?.title,
          players: (await store.select('players', { game_id: game.id })).map((p) => p.name),
        }))),
      };
    },

    // Removes a game with its players and photos.
    async deleteGame({ pin, code }, address) {
      checkPin(pin, address);
      await store.removeGame((await findGame(code)).id);
      return {};
    },

    async openGame({ pin, code }, address) {
      checkPin(pin, address);
      const game = await findGame(code);
      const name = gameName(game);
      await store.update('games', { id: game.id }, { host_hash: hostHash(game.code, name) });
      await press(game, 'over', false);
      return { code: game.code, token: hostToken(game.code), ...(name && { name }) };
    },

    // From the personal QR code on the main screen. A phone that is still
    // signed in as this player keeps its own token, so nothing else changes.
    async comeBack({ code, back, token }) {
      const game = await findGame(code);
      const players = await store.select('players', { game_id: game.id });
      const player = players.find((p) => sameHash(hash(backKey(p)), hash(String(back))));
      if (!player) throw new GameError('not_allowed', 401);
      if (token && hash(String(token)) === player.token_hash) return { code: game.code, name: player.name, token };
      const fresh = newToken();
      await store.update('players', { id: player.id }, { token_hash: hash(fresh) });
      return { code: game.code, name: player.name, token: fresh };
    },

    // rejoin: the player confirmed that the name is theirs, for example after
    // changing browser. The old phone is then signed out.
    async join({ code, name, image, rejoin }) {
      const game = await findGame(code);
      const clean = cleanName(name);
      const jpeg = image && readJpeg(image);
      const photo = jpeg ? { photo_url: await savePhoto(game, jpeg.bytes) } : {};
      const style = (player) => jpeg && services.later(makeNoir(game, 'players', player.id, 'photo_url', photo.photo_url, jpeg.base64));
      const token = newToken();
      const key = { game_id: game.id, name_key: clean.toLowerCase() };
      if (rejoin) {
        const [player] = await store.update('players', key, { token_hash: hash(token), ...photo });
        if (player) {
          style(player);
          return { code: game.code, name: player.name, token };
        }
      }
      try {
        style(await store.insert('players', { ...key, name: clean, token_hash: hash(token), ...photo }));
      } catch (error) {
        if (error instanceof DuplicateError) throw new GameError('name_taken', 409);
        throw error;
      }
      return { code: game.code, name: clean, token };
    },

    // A player's own new name, new photo or both, at any time in the game.
    async profile(input) {
      const { game, player } = await asPlayer(input);
      const name = cleanName(input.name);
      const jpeg = input.image && readJpeg(input.image);
      const photo = jpeg ? { photo_url: await savePhoto(game, jpeg.bytes) } : {};
      try {
        await store.update('players', { id: player.id }, { name, name_key: name.toLowerCase(), ...photo });
      } catch (error) {
        if (error instanceof DuplicateError) throw new GameError('name_taken', 409);
        throw error;
      }
      if (jpeg) services.later(makeNoir(game, 'players', player.id, 'photo_url', photo.photo_url, jpeg.base64));
      return { name };
    },

    async state(input) {
      const { game, player } = await asPlayer(input);
      if (Date.now() - Date.parse(player.last_seen) > 15_000) {
        await store.update('players', { id: player.id }, { last_seen: new Date().toISOString() });
      }
      const people = await loadPeople(game);
      const [shared, phone] = await Promise.all([
        sharedState(game, people),
        phoneFeed({ store, story, game, player, players: people[0], marks: people[1] }),
      ]);
      return { ...shared, me: player.name, now: new Date().toISOString(), phone };
    },

    // Answers a call that rings on every phone. Only the first one gets it.
    async pickUp(input) {
      const { game, player } = await asPlayer(input);
      const look = async () => {
        const [players, marks] = await loadPeople(game);
        return (await phoneFeed({ store, story, game, player, players, marks })).find((e) => e.id === input.eventId);
      };
      const call = await look();
      if (!call) throw new GameError('unknown_item');
      if (!call.open) return call;
      try {
        await store.insert('found_clues', { game_id: game.id, clue_id: `to:${call.id}`, player_id: player.id });
      } catch (error) {
        if (!(error instanceof DuplicateError)) throw error; // someone was faster
      }
      return look();
    },

    async clue(input) {
      const { game, player } = await asPlayer(input);
      const card = story.clues.find((c) => c.code && normal(c.code) === normal(input.clueCode));
      if (!card) return { found: false };
      try {
        await store.insert('found_clues', { game_id: game.id, clue_id: card.id, player_id: player.id });
      } catch (error) {
        if (!(error instanceof DuplicateError)) throw error;
        return { found: false, used: true }; // each card counts once
      }
      const { clue } = dealCards(await store.select('found_clues', { game_id: game.id })).find((d) => d.card === card.id);
      return (clue.step ?? 0) > game.step ? { found: true, saved: true } : { found: true, title: clue.title };
    },

    // step: the chapter that the phone was showing when the player answered.
    // host: the answer was given on the main screen.
    async answer(input) {
      const game = await asEither(input);
      if (input.step !== game.step) return { correct: true }; // someone was faster
      const { gate } = story.steps[game.step];
      if (!gate) throw new GameError('unknown_item');
      if (gate.accept.some((a) => normal(a) === normal(input.answer))) {
        await leaveStep(game, game.step);
        return { correct: true };
      }
      const wrong = gate.wrong ?? {};
      const own = gate.type === 'choice' && Object.hasOwn(wrong, input.answer) ? wrong[input.answer] : null;
      return { correct: false, message: own ?? wrong.default ?? null };
    },

    // shown: how many hints the phone was showing, so two taps give one hint.
    async hint(input) {
      const game = await asEither(input);
      const total = story.steps[game.step].gate?.hints?.length ?? 0;
      const shown = Number(input.shown);
      if (input.step === game.step && shown === game.hints && shown < total) {
        await store.update('games', { id: game.id, step: game.step, hints: shown }, { hints: shown + 1 });
      }
      return {};
    },

    async ask(input) {
      const { game, player } = await asPlayer(input);
      const character = find(story.characters.filter((c) => (c.step ?? 0) <= game.step), input.characterId);
      const question = String(input.question ?? '').trim().slice(0, 500);
      if (!question) throw new GameError('question_missing');
      await limitUse('messages', game, player);
      const history = await store.select('messages', { game_id: game.id, character_id: character.id }, { limit: 16 });
      const reply = await services.askCharacter({
        character, lang: story.lang, playerName: player.name, history, question, now: story.steps[game.step].talk,
      });
      const answer = reply ?? character.fallback[history.length % character.fallback.length];
      const saved = await store.insert('messages', {
        game_id: game.id, player_id: player.id, character_id: character.id, question, answer, live: reply !== null,
      });
      return { id: saved.id, answer };
    },

    // Speaks a stored answer only, so nobody can use the voice for other texts.
    async speak(input) {
      const { game } = await asPlayer(input);
      const [message] = await store.select('messages', { id: String(input.messageId), game_id: game.id });
      if (!message) throw new GameError('unknown_item');
      const audio = await services.speak(message.answer, find(story.characters, message.character_id).voiceId);
      return { audio: audio && audio.toString('base64') };
    },

    async photo(input) {
      const { game, player } = await asPlayer(input);
      const task = find(story.photoTasks.filter((t) => t.step <= game.step), input.taskId);
      const { base64, bytes } = readJpeg(input.image);
      await limitUse('photos', game, player);
      const [url, verdict] = await Promise.all([
        savePhoto(game, bytes),
        services.checkPhoto({ task, lang: story.lang, base64 }),
      ]);
      const approved = verdict?.accepted ?? true;
      const comment = verdict?.comment ?? task.success;
      const row = await store.insert('photos', {
        game_id: game.id, player_id: player.id, task_id: task.id, url, approved, comment, live: verdict !== null,
      });
      services.later(makeNoir(game, 'photos', row.id, 'url', url, base64)); // the check above saw the original
      return { approved, comment };
    },

    async hostState(input) {
      const game = await asHost(input);
      const people = await loadPeople(game);
      const [shared, messages, photos] = await Promise.all([
        sharedState(game, people),
        store.select('messages', { game_id: game.id }, { limit: 10 }),
        store.select('photos', { game_id: game.id }, { limit: 10 }),
      ]);
      const live = (rows) => ({ answered: rows.filter((r) => r.live).length, of: rows.length });
      const players = shared.players.map((p, i) => ({ ...p, back: backKey(people[0][i]) }));
      return { ...shared, front: story.front, players, callNow: !shared.paused && callNow({ story, game, marks: people[1] }), recent: { chat: live(messages), photo: live(photos) } };
    },

    async setStep(input) {
      const game = await asHost(input);
      const step = Number(input.step);
      if (!story.steps[step]) throw new GameError('unknown_item');
      await store.update('games', { id: game.id }, { step, hints: 0 });
      return { step };
    },

    async pause(input) {
      await press(await asHost(input), 'pause', Boolean(input.on));
      return {};
    },

    async noir(input) {
      const game = await asHost(input);
      await press(game, 'noir', Boolean(input.on) !== NOIR_FROM_START);
      return {};
    },

    async approvePhoto(input) {
      const game = await asHost(input);
      await store.update('photos', { id: String(input.photoId), game_id: game.id }, { approved: true });
      return {};
    },
  };

  return async function handle(input, address) {
    if (!input || !Object.hasOwn(actions, input.action)) throw new GameError('unknown_action');
    return actions[input.action](input, address);
  };
}
