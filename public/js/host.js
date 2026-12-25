import { api, askFirst, draw, errorText, guestBook, h, photo, picture, poll, questionBox, saved, setLang, t } from './common.js';
import { ownKeyboard } from './keyboard.js';
import { stageSound } from './stage-sound.js';

const app = document.getElementById('app');
const TITLE = 'The San Carlos Star';
const THEME = 'audio/story/m-lobby.mp3';

// The story is told here, on the shared screen. Browsers want one tap before
// they play sound, and that tap also keeps the screen awake.
const sound = stageSound();
let awake;
async function keepAwake() {
  sound.wake();
  if (awake && !awake.released) return;
  awake = await navigator.wakeLock?.request('screen').catch(() => null);
}
document.addEventListener('click', keepAwake);
document.addEventListener('visibilitychange', () => { if (!document.hidden) keepAwake(); });

showTitle();

// The first screen: a picture, the title and one large button that starts the music.
function showTitle() {
  const game = saved.get('host');
  const heading = h('div');
  // The line for the first page names the house, so it is not in the public files.
  // It comes from the server after the PIN, and this browser then remembers it.
  const showHeading = () => {
    const front = saved.get('front');
    heading.replaceChildren(h('h1', {}, front ?? TITLE), front ? h('p', { className: 'subtitle' }, TITLE) : '');
  };
  showHeading();
  if (game) api('hostState', game).then((s) => { keepFront(s); showHeading(); }).catch(() => {});
  const begin = (next) => () => {
    if (!sound.on) sound.toggle();
    sound.scene({ music: THEME });
    next();
  };
  app.className = 'title';
  app.replaceChildren(heading, h('div', { className: 'panel' },
    h('button', { className: 'big', onclick: begin(game ? () => { const { fresh, ...rest } = game; saved.set('host', rest); run(rest); } : () => showKeypad()) }, t(game && !game.fresh ? 'goOn' : 'begin')),
    game && h('button', { className: 'small', onclick: begin(() => showKeypad()) }, t('startMenu')),
    game?.name && h('p', { className: 'note' }, game.name)));
}

const keepFront = (s) => { if (s.front) saved.set('front', s.front); };

// A picture that fills the screen. What stands on it is placed in percent of the
// picture, so that it stays in place on every screen.
function showPlace(name, ...things) {
  app.className = `place ${name}`;
  app.replaceChildren(h('div', { className: 'view' }, ...things), dialog);
}
const dialog = questionBox();
const FX = (name) => sound.effect(`audio/story/fx-${name}.mp3`);
const CODE_LENGTH = 4;

// The keypad by the outer door. Only the server knows the code.
function showKeypad(message = '') {
  let typed = '';
  let busy = false;
  const note = h('p', { className: 'note', role: 'alert' }, message || t('doorCode'));
  const display = h('output', { ariaLabel: t('doorCode') });
  const pad = h('div', { className: 'keypad' });
  const show = () => { display.textContent = '●'.repeat(typed.length).padEnd(CODE_LENGTH, '–'); };
  async function press(key) {
    if (busy) return;
    pad.classList.remove('denied');
    if (key === 'C') typed = '';
    else if (key === '⌫') typed = typed.slice(0, -1);
    else typed += key;
    show();
    FX('key');
    if (typed.length < CODE_LENGTH) return;
    busy = true;
    const pin = typed;
    try {
      const { games } = await api('games', { pin });
      pad.classList.add('open');
      note.textContent = t('doorOpen');
      FX('buzz');
      removeEventListener('keydown', onKey);
      setTimeout(() => showPlate(pin, games), 1200);
    } catch (error) {
      pad.classList.add('denied');
      note.textContent = errorText(error);
      FX('denied');
      typed = '';
      show();
      busy = false;
    }
  }
  function onKey(event) {
    if (!pad.isConnected) removeEventListener('keydown', onKey);
    else if (/^\d$/.test(event.key)) press(event.key);
    else if (event.key === 'Backspace') press('⌫');
  }
  addEventListener('keydown', onKey);
  show();
  pad.append(display, ...[...'123456789C0⌫'].map((key) => h('button', { type: 'button', onclick: () => press(key), ariaLabel: { C: t('clear'), '⌫': t('back') }[key] ?? key }, key)), note);
  showPlace('door', pad);
}

// The flat door. The name on its plate is the name of the game.
function showPlate(pin, games) {
  const note = h('p', { className: 'note', role: 'alert' });
  const list = h('div', { className: 'games', hidden: true });
  const open = (game) => { saved.set('host', game); run(game); };
  const label = (g) => g.name ?? `${t('noName')} ${g.code}`;
  const plain = (text) => text.normalize('NFD').toUpperCase().replace(/[^\p{L}\p{N}]/gu, ''); // as the server does
  const input = ownKeyboard(h('input', { maxLength: 30, autocomplete: 'off', required: true, placeholder: t('plateName'), ariaLabel: t('plateName') }), 'OK');
  const arrow = h('button', { type: 'button', className: 'arrow', ariaLabel: t('findGames'), onclick: () => { list.hidden = !list.hidden; } }, '▾');

  async function openGame(g) {
    try { open(await api('openGame', { pin, code: g.code })); } catch (error) { note.textContent = errorText(error); }
  }
  async function reload() {
    ({ games } = await api('games', { pin }));
    showGames();
  }
  const askDelete = (text, chosen) => askFirst(dialog, text, t('deleteYes'), async () => {
    note.textContent = t('deleting');
    let result = t('deleted');
    try {
      for (const { code } of chosen) {
        await api('deleteGame', { pin, code });
        if (saved.get('host')?.code === code) saved.clear('host');
      }
    } catch (error) { result = errorText(error); }
    await reload().catch(() => {});
    note.textContent = result;
  });
  function showGames() {
    list.replaceChildren(...(games.length ? games.map(gameCard) : [h('p', {}, t('noGames'))]), games.length > 1
      ? h('button', { type: 'button', className: 'small', onclick: () => askDelete(t('deleteAllSure'), games) }, `${t('deleteAll')} (${games.length})`) : '');
  }
  function gameCard(g) {
    const names = `${t('players')}: ${g.players.join(', ') || '0'}`;
    return h('article', {}, h('strong', {}, label(g)),
      h('small', {}, `${new Date(g.startedAt).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}. ${g.chapter}. ${names}`),
      saved.get('host')?.code === g.code && h('small', {}, h('b', {}, t('thisScreen'))),
      h('div', { className: 'row' },
        h('button', { type: 'button', className: 'small', onclick: () => openGame(g) }, t('openGame')),
        h('button', { type: 'button', className: 'small', onclick: () => askDelete(`${t('deleteSure')} (${label(g)}. ${names})`, [g]) }, t('deleteGame'))));
  }

  const form = h('form', { className: 'plate', onsubmit: async (event) => {
    event.preventDefault();
    note.textContent = '';
    const offer = () => {
      const old = games.find((g) => g.name && plain(g.name) === plain(input.value));
      if (old) askFirst(dialog, t('door_taken'), t('goOnThat'), () => openGame(old), t('otherName'));
      return Boolean(old);
    };
    if (offer()) return;
    try {
      open(await api('create', { pin, name: input.value }));
    } catch (error) {
      note.textContent = errorText(error);
      if (error.code === 'door_taken') { await reload().catch(() => {}); offer(); }
    }
  } }, input, arrow);
  form.id = 'plate';
  const start = h('button', { className: 'big' }, t('newGame'));
  start.setAttribute('form', 'plate');
  showGames();
  showPlace('lobbydoor', form, h('div', { className: 'below' }, start, note, list));
}

function run(credentials) {
  const invite = h('div', { className: 'invite' });
  const chapter = h('div', { className: 'scene' });
  const people = h('div', { className: 'people' });
  const latest = h('div', { className: 'latest' });
  const more = h('dialog', { className: 'more' });
  const moreText = h('div');
  const note = h('p', { className: 'note', role: 'alert' });

  let scene = {};
  const soundButton = h('button', { onclick: () => {
    sound.toggle();
    label();
    if (sound.on) sound.scene(scene);
  } });
  const label = () => {
    soundButton.textContent = t(sound.on ? 'soundOff' : 'soundOn');
    soundButton.className = sound.on ? 'small' : '';
  };

  function setScene(s) {
    if (scene.step === s.step) return;
    const first = scene.step === undefined;
    scene = { step: s.step, music: s.chapter.music, voice: s.chapter.voice };
    if (!first) sound.effect(s.step === s.lastStep ? s.sounds.finale : s.sounds.chapter);
    // When the main screen opens, only the music plays. The host starts the welcome
    // when everybody is there.
    sound.scene(first ? { music: scene.music } : scene);
  }

  // What the players do is shown to everybody: found cards and approved photos.
  const popup = h('button', { className: 'popup', hidden: true });
  const queue = [];
  let known = null;
  let knownStep;
  let popupTimer;
  function showNext() {
    clearTimeout(popupTimer);
    const next = queue.shift();
    popup.hidden = !next;
    if (!next) return;
    sound.effect(next.sound);
    const words = h('div', { className: 'words' }, h('h2', {}, next.title), next.text && h('p', { className: 'prose' }, next.text), h('small', {}, next.by));
    popup.replaceChildren(...[picture(next), words].filter(Boolean));
    fitter.observe(words);
    popupTimer = setTimeout(showNext, next.text ? 15000 : 8000);
  }
  popup.onclick = showNext;
  function announce(s) {
    const cards = s.clues.filter((c) => c.foundBy);
    // Saved cards that open with a new chapter come as one message, not one each.
    const opened = known && s.step !== knownStep ? cards.filter((c) => !known.has(`c${c.id}`)) : [];
    knownStep = s.step;
    if (opened.length) {
      opened.forEach((c) => known.add(`c${c.id}`));
      queue.push({ title: t('nowTitle'), text: opened.map((c) => c.title).join('\n'), by: t('readClues'), sound: s.sounds.clue });
    }
    const news = [
      ...s.savedCards.map((name, i) => ({ id: `s${i}`, title: t('savedTitle'), by: `${t('foundBy')} ${name}`, sound: s.sounds.clue })),
      ...cards.map((c) => ({ id: `c${c.id}`, title: c.title, text: c.text, image: c.image, by: `${t('foundBy')} ${c.foundBy}`, sound: s.sounds.clue })),
      ...s.photos.filter((p) => p.approved).map((p) => ({ id: `p${p.id}`, title: p.comment, image: p.url, filter: p.filter, by: p.by, sound: s.sounds.clue })),
    ];
    if (known) queue.push(...news.filter((n) => !known.has(n.id)));
    known = new Set(news.map((n) => n.id));
    if (popup.hidden && queue.length) showNext();
  }

  function showWayBack(code, player) {
    dialog.replaceChildren(h('h2', {}, `${t('scanBack')} ${player.name}`),
      h('img', { src: `/api/qr?code=${code}&back=${player.back}`, alt: 'QR' }), h('button', {}, t('close')));
    dialog.showModal();
  }

  const sure = (text, yes, action) => askFirst(dialog, text, yes, action);

  async function answer(step, value) {
    try {
      const result = await api('answer', { ...credentials, host: true, step, answer: value });
      note.textContent = result.correct ? '' : result.message ?? t('wrong');
      if (result.correct) refresh(); else sound.effect(sounds.wrong);
    } catch (error) { note.textContent = errorText(error); }
  }

  async function act(action, data) {
    try {
      await api(action, { ...credentials, ...data });
      note.textContent = '';
      refresh();
    } catch (error) { note.textContent = errorText(error); }
  }

  async function startAgain() {
    try {
      saved.set('host', { ...await api('create', { code: credentials.code, token: credentials.token }), fresh: true });
      location.reload(); // to the first screen
    } catch (error) { note.textContent = errorText(error); }
  }

  let sounds = {};
  let chapterStep;
  const ringing = h('p', { className: 'ringing pulse', hidden: true });

  async function load() {
    const s = await api('hostState', credentials);
    setLang(s.lang);
    sound.hold(s.paused);
    pauseScreen.hidden = !s.paused;
    pauseButton.hidden = s.step === 0 || !s.players.length;
    keepFront(s);
    setScene(s);
    sounds = s.sounds;
    sound.call(s.callNow);
    ringing.hidden = !s.callNow;
    ringing.textContent = `📞 ${t('phoneRings')}`;
    announce(s);
    label();
    draw(invite, s.code, () => [h('h2', {}, t('scan')), h('img', { src: `/api/qr?code=${s.code}`, alt: 'QR' }),
      h('p', {}, location.host), h('p', { className: 'code' }, s.code)]);
    app.classList.toggle('lobby', s.step === 0);
    draw(chapter, [s.step, s.chapter, s.gate], () => {
      const drafted = chapter.querySelector('input')?.value ?? ''; // a new hint must not wipe a half-written answer
      const words = h('div', { className: 'words' }, h('h2', {}, s.chapter.title),
        h('p', { className: 'prose' }, s.chapter.text),
        s.gate?.hints.map((text, i) => h('p', { className: 'hint' }, h('b', {}, `${t('hintTitle')} ${i + 1}: `), text)));
      const input = ownKeyboard(h('input', { autocomplete: 'off', maxLength: 100, required: true, placeholder: t('answer'), ariaLabel: t('answer'), value: chapterStep === s.step ? drafted : '' }), t('send'));
      chapterStep = s.step;
      const column = h('div', { className: 'column' }, words, s.gate && h('section', { className: `ask ${s.gate.type}` },
        h('small', {}, t('toSolve')), h('h3', {}, s.gate.question),
        s.gate.type === 'text' && h('form', { className: 'row', onsubmit: (e) => { e.preventDefault(); answer(s.step, input.value); } }, input, h('button', {}, t('send'))),
        s.gate.type === 'text' && h('small', {}, t('eitherLanguage')),
        s.gate.type === 'choice' && h('div', { className: 'choices' }, s.gate.options.map((o) =>
          h('button', { onclick: () => sure(`${s.gate.question} ${o.label}`, o.label, () => answer(s.step, o.id)) }, picture(o), o.label))),
        note),
        !s.gate && note, h('div', { className: 'row' },
        s.step < s.lastStep && (s.gate
          ? h('button', { className: 'small', onclick: () => sure(t('skipSure'), t('skip'), () => act('setStep', { step: s.step + 1 })) }, t('skip'))
          : h('button', { onclick: () => (s.step === 0 ? sure(t('startSure'), t('startYes'), () => act('setStep', { step: 1 })) : act('setStep', { step: s.step + 1 })) }, t(s.step === 0 ? 'start' : 'next'))),
        s.step > 0 && h('button', { className: 'small', onclick: () => act('setStep', { step: s.step - 1 }) }, t('previous')),
        s.gate?.hintsLeft > 0 && h('button', { className: 'small', onclick: () => sure(t('hintSure'), t('hint'), () => act('hint', { host: true, step: s.step, shown: s.gate.hints.length })) }, t('hint')),
        s.chapter.voice && h('button', { className: 'small', onclick: () => { if (!sound.on) { sound.toggle(); label(); sound.scene(scene); } else sound.voice(s.chapter.voice); } }, t(s.step === 0 ? 'welcome' : 'listenAgain'))));
      fitter.disconnect();
      fitter.observe(words);
      note.textContent = '';
      const greeting = s.chapter.greeting;
      return [greeting ? h('div', { className: 'picture poster' }, picture(s.chapter), h('p', {}, h('span', {}, greeting[0]), h('strong', {}, greeting[1]), h('span', {}, greeting[2]))) : picture(s.chapter), s.chapter.video && h('video', { src: s.chapter.video, controls: true, playsInline: true }), column];
    });
    draw(people, s.players, () => [...guestBook(s.players, (p) => showWayBack(s.code, p)), h('small', {}, t('backIn'))]);
    const waiting = s.photos.filter((p) => !p.approved).length;
    draw(latest, s.photos.slice(-3), () => s.photos.slice(-3).map((p) => photo({ src: p.url, filter: p.filter, alt: p.by })));
    const found = s.clues.filter((c) => c.foundBy);
    moreButton.textContent = `${t('clues')}: ${s.clues.length}. ${t('photos')}: ${s.photos.length}${waiting ? ` (${t('tryAgain')}: ${waiting})` : ''}`;
    draw(moreText, [s.clues, s.cardCount, s.savedCards, s.photos, s.recent, s.noir, s.players.length > 0], () => [
      h('div', { className: 'row' }, h('button', { onclick: () => more.close() }, t('close')),
        h('button', { className: 'small', onclick: () => sure(t('leaveSure'), t('leave'), () => { saved.clear('host'); location.reload(); }) }, t('leave')),
        s.players.length > 0 && h('button', { className: 'small', onclick: () => act('noir', { on: !s.noir }) }, t(s.noir ? 'noirOff' : 'noirOn'))),
      h('h3', {}, `${t('clues')}. ${t('cards')}: ${found.length}/${s.cardCount}${s.savedCards.length ? `. ${t('savedCards')}: ${s.savedCards.length}` : ''}`),
      h('div', { className: 'evidence' }, s.clues.map((c) => h('article', {}, picture(c), h('h3', {}, c.title), h('p', { className: 'prose' }, c.text), c.foundBy && h('small', {}, `${t('foundBy')} ${c.foundBy}`)))),
      h('h3', {}, `${t('photos')}: ${s.photos.length}`),
      h('div', { className: 'photos' }, s.photos.map((p) =>
        h('figure', {}, photo({ src: p.url, filter: p.filter }), h('figcaption', {}, `${p.by}: ${p.comment} `,
          p.approved ? h('b', {}, t('approved')) : h('button', { className: 'small', onclick: () => act('approvePhoto', { photoId: p.id }) }, t('approve')))))),
      h('p', {}, h('small', {}, `${t('liveChat')}: ${s.recent.chat.answered}/${s.recent.chat.of}. ${t('livePhoto')}: ${s.recent.photo.answered}/${s.recent.photo.of}.`))]);
  }

  // The text is as large as the screen allows, and never needs scrolling.
  const fitter = new ResizeObserver((entries) => entries.forEach(({ target }) => {
    let size = 1.5;
    do { target.style.fontSize = `${size}em`; size -= 0.03; } while (size > 0.5 && target.scrollHeight > target.clientHeight + 1);
  }));

  more.append(moreText);
  const moreButton = h('button', { className: 'small', onclick: () => more.showModal() });
  const newButton = h('button', { className: 'small', onclick: () => sure(t('newGameSure'), t('newGameYes'), startAgain) }, t('newGameShort'));
  const fullButton = h('button', { className: 'small', onclick: () => {
    const page = document.documentElement;
    if (document.fullscreenElement ?? document.webkitFullscreenElement) (document.exitFullscreen ?? document.webkitExitFullscreen).call(document);
    else (page.requestFullscreen ?? page.webkitRequestFullscreen).call(page);
  } }, t('fullScreen'));
  const pauseButton = h('button', { className: 'small', hidden: true, onclick: () => act('pause', { on: true }) }, `⏸ ${t('pause')}`);
  const pauseScreen = h('div', { className: 'paused', hidden: true }, h('h2', {}, t('pausedTitle')), h('p', {}, t('pausedHost')),
    h('button', { onclick: () => { sound.hold(false); act('pause', { on: false }); } }, t('resume')));
  fullButton.hidden = !(document.fullscreenEnabled ?? document.webkitFullscreenEnabled);

  app.className = 'host';
  app.replaceChildren(h('div', { className: 'side' }, invite, soundButton, h('div', { className: 'pair' }, fullButton, newButton), moreButton, pauseButton, ringing), chapter,
    h('div', { className: 'strip' }, people, latest), popup, pauseScreen, more, dialog);
  const refresh = poll(load, (error) => {
    fitter.disconnect();
    sound.hold(false);
    sound.call(false);
    sound.scene({ music: THEME });
    saved.clear('host'); showKeypad(errorText(error));
  });
}
