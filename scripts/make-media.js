// Makes the pictures, voices, effects and music. Existing files are kept, so
// it can be run again after a problem; delete a file to make it again.
//   node scripts/make-media.js [images|fx|music|voices] [name ...]
// Needs GEMINI_API_KEY and ELEVENLABS_API_KEY in .env. Prints no spoilers.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import story from '../story/game.js';
import phone from '../story/phone.js';
import * as media from '../story/media.js';

const root = new URL('../', import.meta.url);
try { process.loadEnvFile(new URL('.env', root)); } catch { /* reported below */ }
const [what = 'all', ...only] = process.argv.slice(2);
const at = (path) => new URL(`public/${path}`, root);
const image = (n) => at(`images/story/${n}.jpg`);
const audio = (n) => at(`audio/story/${n}.mp3`);
mkdirSync(at('images/story/'), { recursive: true });
mkdirSync(at('audio/story/'), { recursive: true });
let failed = 0;

async function call(url, headers, body) {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, {
      method: body ? 'POST' : 'GET',
      headers: { 'content-type': 'application/json', ...headers },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(300_000),
    });
    if (res.ok) return res;
    const text = (await res.text()).slice(0, 300);
    if (attempt === 3 || ![429, 500, 502, 503].includes(res.status)) throw new Error(`${res.status} ${text}`);
    await new Promise((r) => setTimeout(r, attempt * 8000));
  }
}

async function make(name, file, work) {
  if ((only.length && !only.includes(name)) || existsSync(file)) return;
  try {
    const data = await work();
    if (!data?.length) throw new Error('empty result');
    writeFileSync(file, data);
    console.log(`ok   ${name}  ${Math.round(data.length / 1024)} KB`);
  } catch (error) {
    failed++;
    console.log(`FAIL ${name}  ${error.message}`);
  }
}

async function inGroups(list, size, work) {
  for (let i = 0; i < list.length; i += size) await Promise.all(list.slice(i, i + size).map(work));
}

const gemini = { 'x-goog-api-key': process.env.GEMINI_API_KEY, 'api-revision': '2026-05-20' };
const eleven = { 'xi-api-key': process.env.ELEVENLABS_API_KEY };

async function picture({ prompt, ratio, refs = [] }) {
  const input = [{ type: 'text', text: prompt }];
  for (const ref of refs) input.push({ type: 'image', mime_type: 'image/jpeg', data: readFileSync(image(ref)).toString('base64') });
  const res = await call('https://generativelanguage.googleapis.com/v1beta/interactions', gemini, {
    model: 'gemini-nano-banana-3',
    store: false,
    input,
    response_format: { type: 'image', mime_type: 'image/jpeg', aspect_ratio: ratio, image_size: '1K' },
  });
  const { steps = [] } = await res.json();
  const part = steps.flatMap((s) => s.content ?? []).find((c) => c.type === 'image' && c.data);
  if (!part) throw new Error('no picture in the answer');
  return Buffer.from(part.data, 'base64');
}

const run = (part) => what === 'all' || what === part;

if (run('images')) {
  if (!process.env.GEMINI_API_KEY) { console.log('GEMINI_API_KEY is missing in .env'); failed++; }
  else {
    const one = (i) => make(i.file, image(i.file), () => picture(i));
    await inGroups(media.images.filter((i) => !i.refs), 4, one);
    await inGroups(media.images.filter((i) => i.refs), 2, one); // these use the portraits
  }
}

if (what !== 'images') {
  if (!process.env.ELEVENLABS_API_KEY) { console.log('ELEVENLABS_API_KEY is missing in .env'); failed++; }
  else {
    if (run('fx')) await inGroups(media.sounds, 2, (s) => make(s.file, audio(s.file), async () => Buffer.from(await (await call(
      'https://api.elevenlabs.io/v1/sound-generation', eleven,
      { text: s.text, duration_seconds: s.seconds, loop: s.loop, model_id: 'eleven_text_to_sound_v3' })).arrayBuffer())));
    if (run('music')) await inGroups(media.music, 1, (m) => make(m.file, audio(m.file), async () => Buffer.from(await (await call(
      'https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128', eleven,
      { prompt: m.prompt, music_length_ms: m.seconds * 1000, model_id: 'music_v2_5', force_instrumental: true })).arrayBuffer())));
    if (run('voices')) {
      const lines = [
        ...story.steps.map((s, i) => ({ file: `n${i}`, voice: media.voices.narrator, text: s.say ?? s.text })),
        ...story.characters.map((c, i) => ({ file: `i${i + 1}`, voice: c.voiceId, text: c.intro })),
        ...phone.events.filter((e) => e.type === 'call' && media.voices[e.from])
          .map((e) => ({ file: e.id, voice: media.voices[e.from], text: e.text })),
      ];
      await inGroups(lines, 2, (l) => make(l.file, audio(l.file), async () => Buffer.from(await (await call(
        `https://api.elevenlabs.io/v1/text-to-speech/${l.voice}?output_format=mp3_44100_128`, eleven,
        { text: l.text, model_id: 'eleven_v4' })).arrayBuffer())));
    }
  }
}
process.exitCode = failed ? 1 : 0;
