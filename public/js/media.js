import { errorText, h, t } from './common.js';

// Makes a photo small enough to send quickly: JPEG, at most `size` pixels wide or high.
export async function shrinkPhoto(file, size = 1280) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, size / Math.max(img.naturalWidth, img.naturalHeight));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.naturalWidth * scale);
    canvas.height = Math.round(img.naturalHeight * scale);
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
  } catch {
    throw Object.assign(new Error('bad_photo'), { code: 'bad_photo' });
  } finally {
    URL.revokeObjectURL(url);
  }
}

// iPhones only allow sound that starts from a tap. Playing silence in the tap
// itself keeps this player allowed until the real sound has arrived.
const player = new Audio();
const ringer = new Audio();
const pinger = new Audio();
const SILENCE = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
const clips = new Map();

// Call this from the first tap on the page.
let unlocked = false;
export function unlockSound() {
  if (unlocked) return;
  unlocked = true;
  for (const audio of [player, ringer, pinger]) {
    if (audio.src) continue; // already playing something
    audio.src = SILENCE;
    audio.play().catch(() => { unlocked = false; });
  }
}

// onEnd is called once, when the sound is over or cannot be played.
export function playFile(src, onEnd = () => {}) {
  if (!src) return;
  window.speechSynthesis?.cancel();
  player.onended = player.onerror = () => { player.onended = player.onerror = null; onEnd(); };
  player.src = src;
  player.play().catch(() => {});
}
export function stopFile() {
  player.onended = player.onerror = null;
  player.pause();
}

// Stops every sound on this phone.
export function hush() {
  stopFile();
  stopRing();
  pinger.pause();
  window.speechSynthesis?.cancel();
}

export function ring(src) {
  navigator.vibrate?.([600, 400, 600, 400, 600]);
  if (!src) return;
  ringer.src = src;
  ringer.loop = true; // not before: looping the silence keeps the browser busy
  ringer.play().catch(() => {}); // before the first tap the phone only shows the call
}
export function stopRing() {
  navigator.vibrate?.(0);
  ringer.pause();
}
export function ping(src) {
  navigator.vibrate?.(200);
  if (!src) return;
  pinger.src = src;
  pinger.play().catch(() => {});
}

export async function sayAloud(id, text, lang, loadClip) {
  window.speechSynthesis?.cancel();
  player.onended = player.onerror = null;
  player.src = clips.get(id) ?? SILENCE;
  const started = player.play().catch(() => {});
  if (clips.has(id)) return;
  const clip = await loadClip().catch(() => null);
  await started;
  if (clip) {
    clips.set(id, `data:audio/mpeg;base64,${clip}`);
    player.src = clips.get(id);
    try { await player.play(); return; } catch { /* use the phone's own voice */ }
  }
  if (!window.speechSynthesis) return;
  const speech = new SpeechSynthesisUtterance(text);
  speech.lang = lang === 'sv' ? 'sv-SE' : 'en-GB';
  speechSynthesis.speak(speech);
}

// The field for a photo of yourself. now: the player, if there already is one.
export function selfieField(note, now) {
  const preview = h('img', { alt: '', className: now?.photo && !now.filter ? '' : 'noir', src: now?.photo ?? '', hidden: !now?.photo });
  const text = h('span', {}, t(now?.photo ? 'changePhoto' : 'addPhoto'));
  const input = h('input', { type: 'file', accept: 'image/*', className: 'visually-hidden', onchange: async () => {
    if (!input.files[0]) return;
    try {
      field.image = await shrinkPhoto(input.files[0], 1024);
      preview.src = `data:image/jpeg;base64,${field.image}`;
      preview.className = 'noir';
      preview.hidden = false;
      text.textContent = t('changePhoto');
      note.textContent = '';
    } catch (error) { note.textContent = errorText(error); }
  } });
  const field = { label: h('label', { className: 'selfie' }, input, preview, text), image: undefined }; // image: ready to send
  return field;
}
