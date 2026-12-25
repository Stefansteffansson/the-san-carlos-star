// The phone that each player holds: lock screen, home screen, apps, calls and texts.
import { api, askFirst, draw, errorText, guestBook, h, photo, picture, poll, questionBox, saved, setLang, t } from './common.js';
import { ping, hush, playFile, ring, sayAloud, selfieField, shrinkPhoto, stopFile, stopRing, unlockSound } from './media.js';

const RING_MS = 30_000;
const TYPING_MS = 1500;
const NARRATION_MS = 70_000;
const APPS = {
  story: '🎄', messages: '💬', calls: '📞', camera: '📷', gallery: '🖼️', clues: '🔍', people: '🎭', guests: '🥂',
};
const clock = (date) => new Date(date).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
const listen = (src) => src && h('p', {}, h('button', { className: 'small', onclick: () => playFile(src) }, t('listen')));
const face = ({ image, name }) => h('span', { className: 'face' }, picture({ image }) || name[0].toUpperCase());

export function openPhone(root, me, onLost) {
  let state;
  let chapterSeen = 0; // when this phone saw the chapter begin
  let late = 0; // how far this phone's clock is behind the server's
  let locked = true;
  let view = history.state?.app ? history.state : { app: null, depth: 0 };
  let asking = null; // { characterId, question } while waiting for an answer
  const call = (action, data) => api(action, { code: me.code, token: me.token, ...data });

  // What this phone has already shown. It stays in the browser.
  const memoryKey = () => `phone-${me.code}-${me.name}`;
  const memory = { calls: {}, read: {}, told: {}, marks: {}, step: 0, clues: 0, ...saved.get(memoryKey()) };
  const remember = () => saved.set(memoryKey(), memory);

  // ---- The frame ----
  const time = h('span');
  const showTime = () => { time.textContent = clock(Date.now()); };
  const ticking = setInterval(showTime, 1000); // also without a network
  const lock = h('button', { className: 'lock', onclick: unlock });
  const home = h('div', { className: 'home' });
  const title = h('h1');
  const appBar = h('header', {}, h('button', { className: 'back', onclick: () => history.back() }, '‹'), title);
  const panels = Object.fromEntries([...Object.keys(APPS), 'me'].map((id) => [id, h('section', { className: `app app-${id}` })]));
  const appScreen = h('div', { className: 'open-app' }, appBar, ...Object.values(panels));
  const homeButton = h('button', { className: 'home-button', onclick: goHome });
  const toast = h('button', { className: 'toast', hidden: true });
  const callScreen = h('div', { className: 'call', hidden: true, role: 'dialog' });
  const viewer = h('button', { className: 'viewer', hidden: true, onclick: () => { viewer.hidden = true; } });
  const popup = questionBox();
  const ended = h('div', { className: 'ended', hidden: true });
  const device = h('div', { className: 'device' },
    h('div', { className: 'status' }, time, h('span', { ariaHidden: 'true' }, '5G ▮▮▮▯')),
    home, appScreen, homeButton, lock, toast, viewer, callScreen, ended, popup);

  function unlock() {
    unlockSound();
    keepAwake();
    locked = false;
    render();
  }

  // A sleeping phone cannot ring, so ask the browser to keep the screen on.
  const keepAwake = () => navigator.wakeLock?.request('screen').catch(() => {});
  const onVisible = () => { if (!document.hidden && !locked) keepAwake(); };

  // The back gesture walks through the apps instead of leaving the game.
  function go(app, thread) {
    if (view.app === app && view.thread === thread) return;
    view = { app, thread, depth: view.depth + 1 };
    history.pushState(view, '');
    render();
  }
  function goHome() {
    if (view.depth) history.go(-view.depth);
    else { view = { app: null, depth: 0 }; render(); }
  }
  const onBack = (event) => {
    view = event.state?.app ? event.state : { app: null, depth: 0 };
    render();
  };

  let toastTimer;
  function notify(text, detail, open) {
    clearTimeout(toastTimer);
    toast.replaceChildren(h('strong', {}, text), h('span', {}, detail));
    toast.onclick = () => { toast.hidden = true; if (locked) unlock(); open(); };
    toast.hidden = false;
    toastTimer = setTimeout(() => { toast.hidden = true; }, 6000);
    // The main screen tells the story when a chapter begins, so the phones stay quiet.
    if (callScreen.hidden) ping(Date.now() - chapterSeen > NARRATION_MS && state.sounds.text);
  }

  // ---- Calls ----
  const events = (type) => state.phone.filter((e) => e.type === type);
  const age = (event) => Date.now() + late - Date.parse(event.at);
  let ringing = null; // the event that rings now
  let ringTimer;
  let talkTimer;

  // Looks at what the server sent, and rings or tells about what is new.
  function react() {
    for (const event of state.phone) {
      if (event.type === 'text') {
        if (memory.told[event.id]) continue;
        memory.told[event.id] = 1;
        const [first] = event.messages;
        notify(event.from.name, event.sharedBy ? `${t('sharedBy')} ${event.sharedBy}` : first.text || t('picture'), () => go('messages', threadOf(event)));
        continue;
      }
      if (event.takenBy) {
        if (ringing?.id === event.id) { closeCall(); notify(event.from.name, `${t('answeredBy')} ${event.takenBy}`, () => go('calls')); }
        continue;
      }
      if (memory.calls[event.id]) continue;
      const fresh = !event.quiet && age(event) < RING_MS;
      if (fresh && !ringing && callScreen.hidden) startRinging(event);
      else if (!fresh && ringing?.id !== event.id) miss(event);
    }
    remember();
  }

  function miss(event) {
    memory.calls[event.id] = 'missed';
    notify(event.from.name, event.sharedBy ? `${t('sharedBy')} ${event.sharedBy}` : t('newVoicemail'), () => go('calls'));
  }

  function callFrame(event, ...rest) {
    callScreen.replaceChildren(
      event.from.image ? h('img', { className: 'backdrop', src: event.from.image, alt: '' }) : '', face(event.from),
      h('h2', {}, event.from.name), h('p', {}, event.from.role ?? ''), ...rest.filter(Boolean));
    callScreen.hidden = false;
    popup.close();
  }

  function startRinging(event) {
    ringing = event;
    ring(state.sounds.ring);
    const note = event.open ? t('allRing') : event.secret ? t('onlyYouRings') : '';
    callFrame(event, h('p', { className: 'pulse' }, t('incoming')), h('p', {}, note), h('div', { className: 'call-buttons' },
      h('button', { className: 'red', onclick: () => { memory.calls[event.id] = 'missed'; remember(); closeCall(); } }, t('decline')),
      h('button', { className: 'green', onclick: () => answerCall(event) }, t('answerCall'))));
    ringTimer = setTimeout(() => {
      closeCall();
      refresh(); // now it is a voicemail
    }, Math.max(1000, RING_MS - age(event)));
  }

  function closeCall() {
    clearTimeout(ringTimer);
    clearInterval(talkTimer);
    stopRing();
    if (!ringing) stopFile();
    ringing = null;
    callScreen.hidden = true;
    render();
  }

  async function answerCall(event) {
    clearTimeout(ringTimer);
    stopRing();
    unlockSound();
    locked = false;
    keepAwake();
    let talk = event;
    if (event.open) {
      callFrame(event, h('p', {}, t('connecting')));
      try { talk = await call('pickUp', { eventId: event.id }); } catch (error) {
        closeCall();
        notify(event.from.name, errorText(error), () => go('calls'));
        return;
      }
      if (talk.takenBy) {
        closeCall();
        notify(event.from.name, `${t('answeredBy')} ${talk.takenBy}`, () => go('calls'));
        return;
      }
    }
    ringing = null;
    memory.calls[event.id] = 'answered';
    remember();
    const status = h('p', {}, '0:00');
    const button = h('button', { className: 'red', onclick: closeCall }, t('hangUp'));
    const started = Date.now();
    talkTimer = setInterval(() => {
      const seconds = Math.floor((Date.now() - started) / 1000);
      status.textContent = `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
    }, 500);
    callFrame(talk, status, h('p', { className: 'words prose' }, talk.text), talk.secret && h('p', {}, h('small', {}, t('onlyYou'))), h('div', { className: 'call-buttons' }, button));
    playFile(talk.voice, () => {
      clearInterval(talkTimer);
      status.textContent = t('callEnded');
      button.textContent = t('close');
      button.className = '';
    });
    render();
  }

  function renderCalls() {
    const calls = events('call').filter((e) => !e.open).reverse();
    if (visible('calls')) {
      calls.forEach((e) => { if (!e.takenBy) memory.read[e.id] = 1; });
      remember();
    }
    draw(panels.calls, [calls.map((e) => [e.id, e.text, e.takenBy, e.sharedBy, e.secret]), memory.calls], () => (calls.length ? calls.map((e) => {
      const what = e.takenBy ? `${t('answeredBy')} ${e.takenBy}` : e.sharedBy ? `${t('voicemail')}. ${t('sharedBy')} ${e.sharedBy}`
        : t(memory.calls[e.id] === 'answered' ? 'answered' : 'voicemail');
      return h('article', {}, h('div', { className: 'who' }, face(e.from), h('div', {}, h('strong', {}, e.from.name), h('small', {}, `${clock(e.at)}. ${what}`))),
        !e.takenBy && h('p', { className: 'prose' }, e.text), !e.takenBy && listen(e.voice), e.secret && h('small', {}, t('onlyYou')));
    }) : [h('p', {}, t('noCalls'))]));
  }

  // ---- Messages ----
  const threadOf = (event) => event.from.characterId ?? event.from.id;
  const threadList = h('div');
  const chatLog = h('div', { className: 'log', ariaLive: 'polite' });
  const chatHint = h('p', {}, h('small', {}));
  const question = h('input', { maxLength: 500, autocomplete: 'off', required: true });
  const askButton = h('button');
  const askNote = h('p', { className: 'note', role: 'alert' });
  const askForm = h('form', { className: 'row', onsubmit: ask }, question, askButton);
  const chat = h('div', { className: 'chat' }, chatLog, h('div', { className: 'write' }, askNote, askForm, chatHint));
  panels.messages.append(threadList, chat);
  // A picture makes the thread longer when it has loaded.
  const toEnd = () => { chatLog.scrollTop = chatLog.scrollHeight; };
  chatLog.addEventListener('load', toEnd, true);
  const typing = {}; // event id: how many of its messages are on the screen

  function type(event) {
    if (memory.read[event.id] || event.id in typing) return;
    typing[event.id] = event.quiet || age(event) > 120_000 ? event.messages.length : 0;
    const next = () => {
      if (typing[event.id] >= event.messages.length) { memory.read[event.id] = 1; remember(); render(); return; }
      setTimeout(() => { typing[event.id] += 1; render(); next(); }, TYPING_MS);
    };
    queueMicrotask(next);
  }

  async function ask(event) {
    event.preventDefault();
    const text = question.value.trim();
    if (!text || asking) return;
    asking = { characterId: view.thread, question: text };
    question.value = '';
    askNote.textContent = '';
    render();
    try {
      await call('ask', asking);
      await load();
    } catch (error) {
      askNote.textContent = errorText(error);
      question.value ||= text;
    }
    asking = null;
    render();
  }

  function threads() {
    const all = new Map(state.characters.map((c) => [c.id, { id: c.id, name: c.name, image: c.image, character: c, items: [] }]));
    for (const e of events('text')) {
      const id = threadOf(e);
      if (!all.has(id)) all.set(id, { ...e.from, id, items: [] });
      all.get(id).items.push({ at: e.at, event: e });
    }
    for (const m of state.messages) all.get(m.characterId)?.items.push({ at: m.at, message: m });
    for (const thread of all.values()) {
      thread.items.sort((a, b) => Date.parse(a.at) - Date.parse(b.at));
      thread.last = thread.items.at(-1);
      thread.unread = thread.items.filter((i) => i.event && !memory.read[i.event.id]).length;
    }
    return [...all.values()].sort((a, b) => Date.parse(b.last?.at ?? 0) - Date.parse(a.last?.at ?? 0));
  }

  const bubble = (m, event) => [
    event.sharedBy && m === event.messages[0] && h('small', {}, `${t('sharedBy')} ${event.sharedBy}`),
    m.text && h('p', { className: 'theirs' }, m.text),
    m.image && h('button', { className: 'theirs image', onclick: () => show(m.image) }, picture(m)),
    event.secret && m === event.messages.at(-1) && h('small', {}, t('onlyYou')),
  ].filter(Boolean);

  function renderMessages() {
    const all = threads();
    const open = all.find((x) => x.id === view.thread);
    threadList.hidden = Boolean(open);
    chat.hidden = !open;
    draw(threadList, all.map((x) => [x.id, x.last, x.unread]), () => (all.length ? all.map((x) => h('button', { className: `card who ${x.unread ? 'unread' : ''}`, onclick: () => { askNote.textContent = ''; go('messages', x.id); } },
      face(x), h('span', {}, h('strong', {}, x.name), h('small', {}, x.last?.message?.answer ?? (x.last && (x.last.event.messages.at(-1).text || t('picture'))) ?? t('writeTo'))),
      x.unread ? h('b', { className: 'badge' }, String(x.unread)) : '')) : [h('p', {}, t('noMessages'))]));
    if (!open) return;

    if (visible('messages')) open.items.forEach((i) => i.event && type(i.event));
    const shownOf = (e) => (memory.read[e.id] ? e.messages.length : typing[e.id] ?? 0);
    const waiting = asking?.characterId === open.id ? asking.question : null;
    draw(chatLog, [open.id, open.items.map((i) => (i.event ? [i.event.id, shownOf(i.event), i.event.secret] : i.message.id)), waiting], () => {
      queueMicrotask(toEnd);
      return [
        ...open.items.flatMap(({ event, message: m }) => {
          if (event) {
            const shown = shownOf(event);
            return [...event.messages.slice(0, shown).flatMap((x) => bubble(x, event)), shown < event.messages.length && dots()];
          }
          return [
            h('p', { className: m.by === state.me ? 'mine' : 'mine other' }, h('small', {}, m.by), m.question),
            h('p', { className: 'theirs' }, m.answer, ' ', h('button', {
              className: 'small',
              onclick: () => sayAloud(m.id, m.answer, state.lang, async () => (await call('speak', { messageId: m.id })).audio),
            }, t('listen'))),
          ];
        }),
        waiting && h('p', { className: 'mine' }, waiting),
        waiting && dots(),
      ];
    });
    askForm.hidden = !open.character;
    chatHint.firstChild.textContent = t(open.character ? 'everyoneSees' : 'cannotReply');
    question.placeholder = t('askSomething');
    askButton.textContent = t('send');
    askButton.disabled = Boolean(asking);
  }
  const dots = () => h('p', { className: 'theirs dots', ariaLabel: t('thinking') }, h('i'), h('i'), h('i'));

  // ---- Story ----
  const chapter = h('div', { className: 'scene' });
  const gate = h('section', { className: 'ask' });
  const gateNote = h('p', { className: 'note', role: 'status' });
  const hints = h('div');
  panels.story.append(chapter, gate, gateNote, hints);

  async function answer(value) {
    try {
      const result = await call('answer', { step: state.step, answer: value });
      playFile(state.sounds[result.correct ? 'right' : 'wrong']);
      gateNote.textContent = result.correct ? '' : result.message ?? t('wrong');
      if (result.correct) refresh();
    } catch (error) { gateNote.textContent = errorText(error); }
  }

  async function hint() {
    try {
      await call('hint', { step: state.step, shown: state.gate.hints.length });
      refresh();
    } catch (error) { gateNote.textContent = errorText(error); }
  }

  function renderStory() {
    draw(chapter, state.chapter, () => [picture(state.chapter),
      state.chapter.video && h('video', { src: state.chapter.video, controls: true, playsInline: true }),
      h('h2', {}, state.chapter.title), h('p', { className: 'prose' }, state.chapter.text), listen(state.chapter.voice)]);
    draw(gate, [state.step, { ...state.gate, hints: 0, hintsLeft: 0 }], () => {
      gateNote.textContent = '';
      if (!state.gate) return [];
      const { question: text, type: kind, options } = state.gate;
      if (kind === 'choice') {
        return [h('small', {}, t('toSolve')), h('h3', {}, text), h('div', { className: 'options' }, options.map((o) =>
          h('button', { className: 'card', onclick: () => answer(o.id) }, picture(o), h('strong', {}, o.label))))];
      }
      const input = h('input', { autocomplete: 'off', maxLength: 100, required: true, ariaLabel: t('answer'), placeholder: t('answer') });
      return [h('small', {}, t('toSolve')), h('h3', {}, text), h('form', { className: 'row', onsubmit: (e) => { e.preventDefault(); answer(input.value); } }, input, h('button', {}, t('send'))), h('small', {}, t('eitherLanguage'))];
    });
    draw(hints, [state.gate?.hints, state.gate?.hintsLeft], () => state.gate && [
      ...state.gate.hints.map((text, i) => h('article', {}, h('h3', {}, `${t('hintTitle')} ${i + 1}`), h('p', {}, text))),
      state.gate.hintsLeft > 0 && h('button', { className: 'small', onclick: () => askFirst(popup, t('hintSure'), t('hintYes'), hint) }, t('hint')),
    ]);
  }

  // ---- Clues ----
  const codeInput = h('input', { autocomplete: 'off', autocapitalize: 'characters', maxLength: 40, required: true });
  const codeNote = h('p', { className: 'note', role: 'status' });
  const codeLabel = h('span');
  const codeButton = h('button');
  const clueList = h('div');
  panels.clues.append(h('form', { onsubmit: sendCode }, h('label', {}, codeLabel, codeInput), codeButton, codeNote), clueList);

  async function sendCode(event) {
    event.preventDefault();
    codeButton.disabled = true;
    try {
      const result = await call('clue', { clueCode: codeInput.value });
      codeNote.textContent = result.title ?? t(result.saved ? 'savedCard' : result.used ? 'usedCard' : 'wrongCode');
      playFile(state.sounds[result.found ? 'clue' : 'wrong']);
      if (result.found) { codeInput.value = ''; refresh(); }
    } catch (error) { codeNote.textContent = errorText(error); }
    codeButton.disabled = false;
  }

  function renderClues() {
    codeLabel.textContent = t('enterCode');
    codeButton.textContent = t('send');
    draw(clueList, [state.clues, state.cardCount, state.savedCards], () => [h('p', {}, h('small', {}, `${t('cards')}: ${state.clues.filter((c) => c.foundBy).length}/${state.cardCount}${state.savedCards.length ? `. ${t('savedCards')}: ${state.savedCards.length}` : ''}`)), ...(state.clues.length
      ? state.clues.map((c) => h('article', {}, picture(c), h('h3', {}, c.title), h('p', { className: 'prose' }, c.text), listen(c.voice), c.foundBy && h('small', {}, `${t('foundBy')} ${c.foundBy}`)))
      : [h('p', {}, t('noClues'))])]);
  }

  // ---- People, with the player's own notes on who may have done it ----
  function mark(id) {
    memory.marks[id] = { undefined: 'possible', possible: 'ruledOut' }[memory.marks[id]];
    remember();
    render();
  }
  const renderPeople = () => draw(panels.people, [state.characters, memory.marks, state.suspectBoard], () => state.characters.map((c) => h('article', { className: `suspect ${memory.marks[c.id] ?? ''}` },
    picture(c), h('h3', {}, c.name), c.role && h('small', {}, c.role), h('p', {}, c.intro), h('div', { className: 'row' },
      h('button', { className: 'small', onclick: () => go('messages', c.id) }, t('writeTo')),
      c.introVoice && h('button', { className: 'small', onclick: () => playFile(c.introVoice) }, t('listen')),
      state.suspectBoard && h('button', { className: 'small', onclick: () => mark(c.id) }, t(memory.marks[c.id] ?? 'noMark'))))));

  // ---- Camera and gallery ----
  const photoNote = h('p', { className: 'note', role: 'status' });
  const taskList = h('div');
  let photoTask;
  const picker = h('input', { type: 'file', accept: 'image/*', hidden: true, onchange: sendPhoto });
  panels.camera.append(photoNote, taskList, picker);

  async function sendPhoto() {
    const [file] = picker.files;
    if (!file) return;
    photoNote.textContent = t('sending');
    playFile(state.sounds.shutter);
    try {
      const { comment } = await call('photo', { taskId: photoTask, image: await shrinkPhoto(file) });
      photoNote.textContent = comment;
      refresh();
    } catch (error) { photoNote.textContent = errorText(error); }
    picker.value = '';
  }

  function show(src, filter) {
    viewer.replaceChildren(photo({ src, filter }));
    viewer.hidden = false;
  }

  function renderPictures() {
    draw(taskList, [state.photoTasks, state.photos], () => (state.photoTasks.length
      ? state.photoTasks.map((task) => h('article', {},
        h('h3', {}, task.title), h('p', { className: 'prose' }, task.text),
        h('button', { onclick: () => { photoTask = task.id; picker.click(); } }, t('takePhoto')),
        h('div', { className: 'photos' }, state.photos.filter((p) => p.taskId === task.id).map((p) => h('figure', {}, photo({ src: p.url, filter: p.filter, loading: 'lazy' }),
          h('figcaption', {}, `${p.by}: ${p.comment} `, h('b', {}, p.approved ? t('approved') : t('tryAgain'))))))))
      : h('p', {}, t('noTasks'))));
    const pictures = [
      ...state.photos.map((p) => [p.url, p.by, p.filter]),
      ...events('text').flatMap((e) => (memory.read[e.id] ? e.messages.filter((m) => m.image).map((m) => [m.image, e.from.name]) : [])),
      ...state.clues.filter((c) => c.image).map((c) => [c.image, c.title]),
    ];
    draw(panels.gallery, pictures, () => (pictures.length ? h('div', { className: 'photos' }, pictures.map(([src, text, filter]) =>
      h('figure', {}, h('button', { className: 'plain', onclick: () => show(src, filter) }, photo({ src, filter, loading: 'lazy', onerror() { this.closest('figure').remove(); } })), h('figcaption', {}, text)))) : h('p', {}, t('noPictures'))));
  }

  // ---- The player's own name and photo ----
  const myself = () => state.players.find((p) => p.name === state.me) ?? { name: state.me };
  function renderMe() {
    draw(panels.me, state.me, () => {
      const name = h('input', { maxLength: 24, autocomplete: 'given-name', required: true, value: state.me });
      const note = h('p', { className: 'note', role: 'status' });
      const button = h('button', {}, t('save'));
      const selfie = selfieField(note, myself());
      return [h('form', { onsubmit: async (e) => {
        e.preventDefault();
        button.disabled = true;
        note.textContent = t('sending');
        try {
          const result = await call('profile', { name: name.value, image: selfie.image });
          selfie.image = undefined;
          me.name = result.name;
          saved.set('player', me);
          remember();
          await load();
          toast.hidden = true;
          notify(t('savedMe'), result.name, () => go('guests'));
          note.textContent = '';
        } catch (error) { note.textContent = errorText(error); }
        button.disabled = false;
      } }, h('label', {}, t('yourName'), name), selfie.label, h('small', {}, t('photoNote')), button, note)];
    });
  }

  // ---- Everything on the screen ----
  const visible = (app) => !locked && view.app === app && callScreen.hidden;

  function badges() {
    return {
      story: state.step > memory.step ? 1 : 0,
      messages: events('text').filter((e) => !memory.read[e.id]).length,
      calls: events('call').filter((e) => !e.open && !e.takenBy && memory.calls[e.id] === 'missed' && !memory.read[e.id]).length,
      clues: Math.max(0, state.clues.length - memory.clues),
    };
  }

  function render() {
    if (!state) return;
    if (visible('story') && memory.step !== state.step) { memory.step = state.step; remember(); }
    if (visible('clues') && memory.clues !== state.clues.length) { memory.clues = state.clues.length; remember(); }
    renderStory();
    renderMessages();
    renderCalls();
    renderClues();
    renderPeople();
    renderPictures();
    renderMe();
    draw(panels.guests, state.players, () => guestBook(state.players));

    const count = badges();
    const now = clock(Date.now());
    showTime();
    document.title = state.title;
    lock.hidden = !locked;
    home.hidden = Boolean(view.app);
    appScreen.hidden = !view.app;
    homeButton.ariaLabel = t('home');
    appBar.firstChild.ariaLabel = t('back');
    for (const [id, panel] of Object.entries(panels)) panel.hidden = id !== view.app;
    if (view.app) title.textContent = threads().find((x) => view.app === 'messages' && x.id === view.thread)?.name ?? t(view.app);

    const wallpaper = () => h('div', { className: 'wallpaper' }, picture(state.chapter));
    draw(lock, [now, state.chapter.image, count], () => [wallpaper(), h('span', { className: 'clock' }, now),
      h('span', {}, new Date().toLocaleDateString(state.lang, { weekday: 'long', day: 'numeric', month: 'long' })),
      h('span', { className: 'waiting' },
        count.messages > 0 && h('span', {}, `${t('newMessages')}: ${count.messages}`), count.calls > 0 && h('span', {}, `${t('missedCalls')}: ${count.calls}`)),
      h('strong', {}, t('openPhone'))]);
    draw(home, [state.step, state.chapter, state.gate?.question, count, myself()], () => [wallpaper(),
      h('button', { className: 'myself', onclick: () => go('me') }, h('span', { className: 'face' }, myself().photo ? photo({ src: myself().photo, filter: myself().filter }) : '📷'),
        h('span', {}, h('strong', {}, state.me), h('small', {}, t(myself().photo ? 'editMe' : 'addMe'))), h('span', { ariaHidden: 'true' }, '›')),
      h('button', { className: 'widget', onclick: () => go('story') }, h('small', {}, `${t('chapter')} ${state.step}/${state.lastStep}`), h('strong', {}, state.chapter.title), state.gate && h('span', {}, state.gate.question)),
      h('div', { className: 'icons' }, Object.entries(APPS).map(([id, icon]) => h('button', { onclick: () => go(id) },
        h('span', { className: `icon icon-${id}` }, icon, count[id] ? h('b', { className: 'badge' }, String(count[id])) : ''), t(id))))]);
  }

  async function load() {
    const before = state;
    state = await call('state');
    if (state.step !== before?.step) chapterSeen = Date.now();
    late = Date.parse(state.now) - Date.now();
    setLang(state.lang);
    if (before && state.step > before.step && !visible('story')) notify(t('newChapter'), state.chapter.title, () => go('story'));
    const still = state.over || state.paused; // a screen that covers the phone
    draw(ended, state.over, () => (state.over ? [h('h2', {}, t('endedTitle')), h('p', {}, t('endedText'))] : [h('h2', {}, t('pausedTitle')), h('p', {}, t('pausedPhone'))]));
    if (ended.hidden && still) { closeCall(); hush(); toast.hidden = true; popup.close(); }
    ended.hidden = !still;
    if (!still) react();
    render();
  }

  // The iPhone keyboard covers the page instead of making it smaller.
  const seen = window.visualViewport;
  function fitScreen() {
    if (seen.scale > 1.01) return; // zoomed in by the player
    const keyboard = innerHeight - seen.height > 120;
    root.style.height = keyboard ? `${seen.height}px` : '';
    if (keyboard) { scrollTo(0, 0); if (view.app === 'messages') toEnd(); }
  }
  seen?.addEventListener('resize', fitScreen);

  root.className = 'phone';
  root.replaceChildren(device);
  addEventListener('popstate', onBack);
  document.addEventListener('visibilitychange', onVisible);
  const refresh = poll(load, (error) => {
    if (ringing || !callScreen.hidden) closeCall();
    clearInterval(ticking);
    popup.close();
    removeEventListener('popstate', onBack);
    document.removeEventListener('visibilitychange', onVisible);
    seen?.removeEventListener('resize', fitScreen);
    root.style.height = '';
    onLost(error);
  });
}
