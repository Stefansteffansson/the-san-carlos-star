import { TEXT } from './text.js';

let lang = (navigator.language || 'en').startsWith('sv') ? 'sv' : 'en';
export function setLang(value) {
  lang = value;
  document.documentElement.lang = value;
}
export const t = (key) => TEXT[lang][key];
export const errorText = (error) => t(error.code) ?? t('server_error');

export async function api(action, data) {
  let res;
  let body;
  try {
    res = await fetch('/api/game', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ action, ...data }),
      signal: AbortSignal.timeout(30000),
    });
    body = await res.json();
  } catch {
    throw Object.assign(new Error('offline'), { code: 'offline' });
  }
  if (!res.ok) throw Object.assign(new Error(body.error), { code: body.error });
  return body;
}

// h('button', { onclick }, 'Text') makes an element. Text is always escaped.
export function h(tag, props = {}, ...children) {
  const el = Object.assign(document.createElement(tag), props);
  el.append(...children.flat().filter((c) => c != null && c !== false));
  return el;
}

// With onPick the names are buttons, as on the main screen.
export const guestBook = (players, onPick) => [
  h('h3', {}, `${t('guestBook')} (${players.length})`),
  h('ul', { className: 'guests' }, players.map((p) => {
    const face = [h('span', {}, p.photo ? photo({ src: p.photo, filter: p.filter }) : p.name[0].toUpperCase()), p.name];
    return h('li', { className: p.online ? 'online' : '' }, onPick ? h('button', { onclick: () => onPick(p) }, face) : face);
  })),
];

// A player's photo. The filter shows until Gemini's noir version is ready.
export const photo = ({ filter, ...props }) => h('img', { alt: '', className: filter ? 'noir' : '', ...props });

// The browser's own question box would leave full screen, stop the page and look
// out of place. A tap anywhere closes this one.
export const questionBox = () => {
  const box = h('dialog', { className: 'back', onclick: () => box.close() });
  return box;
};
export function askFirst(box, text, yes, action, no = t('cancel')) {
  box.replaceChildren(h('h2', {}, text), h('div', { className: 'row' }, h('button', { onclick: action }, yes), h('button', { className: 'small' }, no)));
  box.showModal();
}

// A picture that is missing leaves no trace on the page.
export const picture = ({ image, filter }) => image && h('img', { className: filter ? 'picture noir' : 'picture', src: image, alt: '', onerror() { this.remove(); } });

// Redraws only when the data changed, so scrolling and typing are left alone.
const drawn = new WeakMap();
export function draw(el, data, build) {
  const key = JSON.stringify([lang, data]);
  if (drawn.get(el) === key) return;
  drawn.set(el, key);
  el.replaceChildren(...[build()].flat().filter(Boolean));
}

export const saved = {
  get(key) { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* private mode */ } },
  clear(key) { try { localStorage.removeItem(key); } catch { /* private mode */ } },
};

// Calls load() now and every few seconds, and at once when the phone wakes up.
export function poll(load, onFatal) {
  const banner = document.getElementById('offline');
  let timer;
  let running = false;
  let stopped = false;
  let again = false;
  async function tick() {
    if (stopped) return;
    if (running) { again = true; return; }
    running = true;
    clearTimeout(timer);
    try {
      await load();
      banner.hidden = true;
    } catch (error) {
      if (['not_allowed', 'no_such_game'].includes(error.code)) {
        stopped = true;
        banner.hidden = true;
        onFatal(error);
      } else {
        banner.textContent = t('reconnecting');
        banner.hidden = false;
      }
    }
    running = false;
    if (stopped) return;
    timer = setTimeout(tick, again ? 0 : document.hidden ? 15000 : 3000);
    again = false;
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  tick();
  return tick;
}
