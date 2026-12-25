// Music, voices and effects on the main screen.
// It uses Web Audio because an iPad ignores the volume of ordinary players, and
// blocks every new player that was not started by a tap. Here one tap is enough
// for the whole evening, and the music can go down while somebody speaks.
const MUSIC = 0.6;
const UNDER_VOICE = 0.15;
const UNDER_CALL = 0.1;

export function stageSound() {
  let context;
  let on = false;
  let track = null; // the music that should play
  let playing = null; // { gain, source } of that music
  let voice = null;
  let calling = false;
  let held = false; // the game is paused

  const level = () => (voice ? UNDER_VOICE : calling ? UNDER_CALL : MUSIC);
  function fade(gain, to, seconds = 1) {
    const now = context.currentTime;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(to, now + seconds);
  }
  const setLevel = () => { if (playing) fade(playing.gain, level()); };

  async function load(src) {
    const response = await fetch(src);
    if (!response.ok) throw new Error(src);
    return context.decodeAudioData(await response.arrayBuffer());
  }
  function start(buffer, volume, loop = false) {
    const source = Object.assign(context.createBufferSource(), { buffer, loop });
    const gain = context.createGain();
    gain.gain.value = volume;
    source.connect(gain).connect(context.destination);
    source.start();
    return { source, gain };
  }

  async function playMusic(src) {
    if (track === src) return;
    track = src;
    if (playing) {
      const old = playing;
      playing = null;
      fade(old.gain, 0, 1.5);
      old.source.stop(context.currentTime + 1.6);
    }
    if (!src) return;
    try {
      const buffer = await load(src);
      if (track !== src) return; // the story has moved on
      playing = start(buffer, 0, true);
      setLevel();
    } catch { if (track === src) track = null; }
  }

  let wanted; // the voice asked for last
  function stopVoice() {
    wanted = null;
    if (!voice) return;
    voice.source.onended = null;
    voice.source.stop();
    voice = null;
    setLevel();
  }
  async function playVoice(src) {
    stopVoice();
    if (!on || !src) return;
    wanted = src;
    try {
      const buffer = await load(src);
      if (wanted !== src || voice) return;
      voice = start(buffer, 1);
      voice.source.onended = () => { voice = null; setLevel(); };
      setLevel();
    } catch { /* the text is on the screen */ }
  }

  return {
    get on() { return on; },
    // Must be called from a tap.
    toggle() {
      on = !on;
      if (!context) {
        // Play even when the iPad is in silent mode.
        try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { /* older Safari */ }
        context = new (window.AudioContext ?? window.webkitAudioContext)();
      }
      if (on && !held) context.resume(); else context.suspend();
    },
    // After a call or a locked screen an iPad leaves the sound paused.
    wake() { if (on && !held && context.state !== 'running') context.resume().catch(() => {}); },
    scene({ music, voice: speech }) { if (on) { playMusic(music); playVoice(speech); } },
    voice: playVoice,
    async effect(src) {
      if (!on || !src) return;
      try { start(await load(src), 0.9); } catch { /* only an effect */ }
    },
    // Stops everything where it is, and goes on from there.
    hold(active) {
      if (held === active) return;
      held = active;
      if (on) (held ? context.suspend() : context.resume()).catch(() => {});
    },
    call(active) { if (calling !== active) { calling = active; if (context) setLevel(); } },
  };
}
