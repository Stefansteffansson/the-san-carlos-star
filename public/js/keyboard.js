// The game's own keyboard for the main screen, so that the iPad's keyboard does
// not cover the game. It is used on touch screens only, and a real keyboard
// still works. To turn it off: open host.html?keyboard=off, or press the iPad key.
import { h, t } from './common.js';

const LETTERS = ['1234567890', 'qwertyuiopå', 'asdfghjklöä', "zxcvbnmé-'"];
const SIGNS = ['1234567890', '@&#%+=*/\\()', ':;"_~^|<>[]', '€£$üæøñèçà'];

let on = navigator.maxTouchPoints > 0 && new URLSearchParams(location.search).get('keyboard') !== 'off';
let field = null; // the text field that the keyboard writes in
let sendWord = '';
let signs = false;
let shift = 0; // 1: the next letter, 2: all letters
let hiding;
let repeating;
const app = document.getElementById('app');
const panel = h('div', { className: 'keys', hidden: true, role: 'group' });
document.body.append(panel);

// Lets a text field use this keyboard. send: the word on the key that sends it.
export function ownKeyboard(input, send) {
  if (!on) return input;
  input.inputMode = 'none'; // the iPad then leaves its own keyboard away
  input.spellcheck = false;
  input.setAttribute('autocorrect', 'off');
  input.setAttribute('autocapitalize', 'off');
  input.addEventListener('focus', () => { if (on) show(input, send); });
  input.addEventListener('pointerdown', () => { if (on && document.activeElement === input) show(input, send); });
  // Late, because a button that is being pressed must not move away.
  input.addEventListener('blur', () => { clearTimeout(hiding); hiding = setTimeout(hide, 300); });
  input.addEventListener('keydown', (event) => { if (event.isTrusted) hide(); }); // a real keyboard
  return input;
}

function show(input, send) {
  clearTimeout(hiding);
  if (field === input && !panel.hidden) return;
  field = input;
  sendWord = send;
  signs = false;
  shift = input.value ? 0 : 1;
  panel.hidden = false;
  render();
  place();
}

function hide() {
  clearTimeout(hiding);
  clearInterval(repeating);
  panel.hidden = true;
  app.style.translate = '';
}

// Moves the game up when the question or the field would be behind the keys.
function place() {
  if (panel.hidden) return;
  const moved = parseFloat(app.style.translate.split(' ')[1]) || 0;
  const box = (field.closest('.ask') ?? field).getBoundingClientRect();
  const line = field.getBoundingClientRect();
  const room = panel.getBoundingClientRect().top - 10;
  const up = Math.max(0, Math.min(box.bottom - moved - room, box.top - moved - 8), line.bottom - moved - room);
  app.style.translate = up ? `0 ${-Math.round(up)}px` : '';
}
addEventListener('resize', place);

// The page draws a question again when a hint arrives. Then go on in the new field.
setInterval(() => {
  if (panel.hidden) return;
  if (!field.isConnected) {
    const next = [...app.querySelectorAll('input')].find((i) => i.ariaLabel === field.ariaLabel && i.inputMode === 'none');
    if (!next) return hide();
    const at = field.selectionStart;
    field = next;
    next.focus();
    next.setSelectionRange(at, at);
  }
  place();
}, 300);

function write(text, from = field.selectionStart, to = field.selectionEnd) {
  if (field.maxLength > 0 && field.value.length - (to - from) + text.length > field.maxLength) return;
  field.setRangeText(text, from, to, 'end');
  if (field.selectionEnd === field.value.length) field.scrollLeft = field.scrollWidth;
  field.dispatchEvent(new Event('input', { bubbles: true }));
}

const actions = {
  shift() { shift = (shift + 1) % 3; render(); },
  signs() { signs = !signs; render(); },
  delete() {
    const { selectionStart: from, selectionEnd: to } = field;
    if (from !== to) write('', from, to);
    else if (from > 0) write('', from - 1, from);
    if (!field.value && !shift) { shift = 1; render(); }
  },
  left() { const at = Math.max(0, field.selectionStart - 1); field.setSelectionRange(at, at); },
  right() { const at = field.selectionEnd + 1; field.setSelectionRange(at, at); },
  close() { field.blur(); hide(); },
  send() {
    const { form } = field;
    if (field.value.trim()) actions.close();
    if (form.requestSubmit) form.requestSubmit();
    else (form.querySelector('button:not([type="button"])') ?? document.querySelector(`button[form="${form.id}"]`)).click();
  },
};

function press(key) {
  if (!field?.isConnected) return;
  if (document.activeElement !== field) field.focus();
  if (actions[key]) return actions[key]();
  write(shift ? key.toLocaleUpperCase() : key);
  if (shift === 1) { shift = 0; render(); }
}

function key(name, label = name, className = '') {
  const button = h('button', { type: 'button', tabIndex: -1, className, ariaLabel: { ' ': t('space') }[name] ?? (actions[name] ? t(`key_${name}`) : label) }, label);
  // On the first touch, not when the finger leaves: fast typing loses no letters.
  button.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    button.classList.add('down');
    setTimeout(() => button.classList.remove('down'), 130);
    press(name);
    clearInterval(repeating);
    if (['delete', 'left', 'right'].includes(name)) {
      const start = Date.now();
      repeating = setInterval(() => { if (Date.now() - start > 450) press(name); }, 80);
    }
  });
  return button;
}
for (const end of ['pointerup', 'pointercancel']) addEventListener(end, () => clearInterval(repeating));

// These keep the cursor in the field, and stop the zoom of a double tap.
const keep = (event) => { if (!event.target.closest('.system')) event.preventDefault(); };
panel.addEventListener('touchstart', keep, { passive: false });
panel.addEventListener('mousedown', keep);

function render() {
  const rows = (signs ? SIGNS : LETTERS).map((row) => [...row].map((c) => key(c, shift ? c.toLocaleUpperCase() : c)));
  rows[0].push(key('delete', '⌫', 'wide'));
  rows[3].unshift(key('shift', shift === 2 ? '⇪' : '⇧', `wide${shift ? ' lit' : ''}`));
  // The way out: from now on the iPad's keyboard, until the page is loaded again.
  const system = h('button', { type: 'button', tabIndex: -1, className: 'wide system', ariaLabel: t('systemKeys'), onclick: () => {
    on = false;
    for (const input of document.querySelectorAll('input[inputmode="none"]')) input.inputMode = 'text';
    const input = field;
    input.blur();
    hide();
    input.focus();
  } }, '⌨ iPad');
  rows.push([key('signs', signs ? 'abc' : '#+=', 'wide'), key(','), key('.'), key('&'), key(' ', ' ', 'space'), key('?'), key('!'),
    key('left', '◂'), key('right', '▸'), system, key('close', '▾'), key('send', sendWord, 'wide send')]);
  panel.replaceChildren(...rows.map((row) => h('div', {}, row)));
}
