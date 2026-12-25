// SPOILERS. What scripts/make-media.js should make. Voices read the texts in game.js.
const STYLE = 'Richly detailed painterly illustration for an elegant mystery game, Stockholm in winter in the present day but timeless, deep teal shadows and warm gold candlelight, film noir mood with Christmas warmth, fine brushwork, cinematic light. No text, no letters, no numbers, no watermark, no border.';
const SCENE = 'Vertical composition, the most important thing in the upper two thirds, darker and calmer at the bottom.';
const OBJECT = 'Close-up still life of evidence on dark wood, seen slightly from above, one warm lamp.';
const FACE = 'Portrait from the chest up, facing the viewer, expressive and slightly humorous, dark teal wall behind, warm side light. A fictional person.';
const STAR = 'a traditional Filipino parol, a large five-pointed Christmas star lantern of thin translucent capiz shell in soft pink, green, gold and blue, in a round frame';

export const images = [
  { file: 'p1', ratio: '3:4', prompt: `${FACE} Professor Alma Winter, 68, astronomer, short silver hair, round glasses, dark brown skin, plum velvet jacket with a small brass telescope pin, one eyebrow raised.` },
  { file: 'p2', ratio: '3:4', prompt: `${FACE} Bruno Berg, 55, cook, big and warm, grey moustache, flour on his face and white cook's jacket, holding a rolling pin, dramatic worried look.` },
  { file: 'p3', ratio: '3:4', prompt: `${FACE} Greta Holm, 47, caretaker, weathered face, red hair in a thick braid, heavy wool sweater, arms crossed, dry look, a husky dog beside her.` },
  { file: 'p4', ratio: '3:4', prompt: `${FACE} Odette Frost, 61, elegant silver-blonde hair pinned up, emerald evening dress, pearl earrings, thin chain with a key at her neck, kind and tired smile.` },
  { file: 'p5', ratio: '3:4', prompt: `${FACE} Pip Santos, 24, a Filipino engineering student, warm brown skin, thick black hair slightly messy, dark red Christmas sweater with a small star, apron with flour on it, quick bright smile, a little nervous, key on a chain.` },
  { file: 'p6', ratio: '3:4', prompt: `${FACE} Viktor Vale, 52, once famous singer, black hair with grey sides, white silk scarf, midnight blue dinner jacket, theatrical proud pose.` },

  { file: 's0', ratio: '9:16', prompt: `${SCENE} A tall apartment house in a Swedish suburb on a snowy night, many windows with golden Christmas stars and candles, and a glowing glass-roofed winter garden on top of the building, bright stars, deep untouched snow, pine trees.` },
  { file: 's1', ratio: '9:16', prompt: `${SCENE} A glass-roofed winter garden with plants, seen from below: a seven-metre Christmas tree with lit candles under the glass roof, an empty red silk ribbon hanging above its top, dinner guests as dark figures looking up in shock.` },
  { file: 's2', ratio: '9:16', prompt: `${SCENE} A large five-pointed star of clear melting ice, hanging from a red silk ribbon, water drops falling and catching candlelight, dark hall behind.` },
  { file: 's3', ratio: '9:16', prompt: `${SCENE} A caretaker's basement office at night with a mysterious old iron key cabinet on the wall with four brass wheels, tools, a lamp, long shadows of people on the wall.` },
  { file: 's4', ratio: '9:16', prompt: `${SCENE} A narrow dark gallery with a wooden rail high above a candlelit winter garden, a heavy closed door, the top of a Christmas tree just below, moonlight through a glass roof.` },
  { file: 's5', ratio: '9:16', refs: ['p4'], prompt: `${SCENE} The woman in the reference picture sits alone at a long party table in a candlelit winter garden, a sealed letter in her hands, a tender and sad moment, other people standing quietly in the shadows.` },
  { file: 's6', ratio: '9:16', refs: ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'], prompt: `${SCENE} Midnight in a glass-roofed winter garden: ${STAR} hangs shining above a candlelit Christmas tree, its light throws pink, green, gold and blue colours over the whole room. The six people in the reference pictures stand together, smiling and looking up.` },

  { file: 'e1', ratio: '4:3', prompt: `${OBJECT} A wet red silk ribbon with a tightly closed knot and an empty loop, water drops around it.` },
  { file: 'e2', ratio: '4:3', prompt: `${OBJECT} Wet Christmas parcels under a tree, damp wrapping paper, blank name tags with blurred blue ink stains, a small pool of water.` },
  { file: 'c1', ratio: '4:3', prompt: `${OBJECT} A torn page from a notebook with an ink drawing of a pot, a round moon and small stars, a fountain pen, round glasses.` },
  { file: 'c2', ratio: '4:3', prompt: `${OBJECT} An open old guest book with illegible flowing handwriting, an inkwell, and a pair of new shiny shoes with water drops beside it.` },
  { file: 'c3', ratio: '4:3', prompt: `${OBJECT} Trays full of golden Swedish saffron buns shaped like the letter S with raisins, and a phone standing on a kitchen shelf with a video call from a smiling middle-aged Filipino woman in a room with bright star lanterns.` },
  { file: 'c4', ratio: '4:3', prompt: `Untouched deep snow at night in front of the entrance of a tall apartment house, exactly one single line of footprints leading to the door, blue light, a warm lamp over the door.` },
  { file: 'c5', ratio: '4:3', prompt: `A small music room with a piano and a glowing lamp, a folded note on the floor just inside the door, nobody in the room, seen from the door.` },
  { file: 'e5', ratio: '4:3', prompt: `${OBJECT} A small black leather book beside old brass keys on hooks, one key with an unbroken red wax seal.` },
  { file: 'e6', ratio: '4:3', prompt: `A narrow indoor gallery high above a candlelit winter garden, a long brass hook on the wall with a drop of water at its end, the top of a Christmas tree close by.` },
  { file: 'e7', ratio: '4:3', prompt: `A sad old chest freezer in a big kitchen with its door open, melted water on the tiles, a blank paper note tied to the handle, onions on a table.` },
  { file: 'e8', ratio: '4:3', prompt: `${OBJECT} A cream-coloured letter with illegible elegant handwriting, a broken blue wax seal, a pearl earring and a small candle.` },

  // For the phones
  { file: 'g1', ratio: '4:3', prompt: `Phone snapshot of an old husky dog with a grey face on a worn sofa in a small cosy home, looking away very guiltily, a piece of string from a sausage hanging from its mouth, Christmas lights in the window.` },
  { file: 'g2', ratio: '4:3', prompt: `Phone snapshot of a huge, proud tower of golden Swedish saffron buns shaped like the letter S with raisins on a floury kitchen table, warm light, steam.` },
  { file: 'g3', ratio: '4:3', prompt: `Phone snapshot of a few terribly wrapped Christmas presents on a carpet, crumpled paper, a ridiculous amount of clear tape everywhere, tape stuck to a white silk scarf beside them, comic.` },
  { file: 'g4', ratio: '4:3', prompt: `Phone snapshot of a brass telescope on a small snowy balcony at night, pointing at one bright planet in a clear dark sky, a cup of tea on the railing.` },
  { file: 'g5', ratio: '4:3', prompt: `Bad blurry phone snapshot taken in an almost dark dining room, lit by one candle: a mystery hand in a dark sleeve reaches for a dessert on a long party table, motion blur, comic.` },
].map((i) => ({ ...i, prompt: `${i.prompt} ${STYLE}` }));

export const sounds = [
  { file: 'fx-join', seconds: 2, text: 'A brass doorbell, one clear friendly ding, short warm room echo' },
  { file: 'fx-clue', seconds: 2.5, text: 'Old paper unfolding, then a soft magical celesta sparkle, mystery game clue found' },
  { file: 'fx-wrong', seconds: 1.5, text: 'A locked old wooden door handle rattling briefly, dull thud, no voice' },
  { file: 'fx-right', seconds: 3, text: 'Heavy iron lock turning and clicking open, followed by a warm rising harp chord' },
  { file: 'fx-chapter', seconds: 5, text: 'Deep grandfather clock chime once in a large glass hall, winter wind outside, mysterious' },
  { file: 'fx-finale', seconds: 8, text: 'Church bells far away over a snowy town, shimmering crystal chimes, joyful and magical' },

  { file: 'fx-ring', seconds: 4, loop: true, text: 'Elegant old-fashioned telephone ringtone, a soft brass bell with a light celesta melody, one ring then a short pause, clean recording' },
  { file: 'fx-text', seconds: 1, text: 'Short soft phone message notification, two small crystal bell notes' },
  { file: 'fx-shutter', seconds: 0.6, text: 'A single old camera shutter click' },
  // For the way in: the keypad at the outer door
  { file: 'fx-key', seconds: 0.5, text: 'One single short press of a metal button on a door entry keypad, soft click with a tiny electronic beep, clean and close' },
  { file: 'fx-denied', seconds: 1, text: 'Door entry keypad refuses a wrong code, two short low electronic beeps, gentle, clean, no voice' },
  { file: 'fx-buzz', seconds: 3, text: 'Apartment house entrance door buzzer, a steady electric lock buzz, then a clack and a heavy door swinging open, stairwell echo, no voice' },
  { file: 'k7', seconds: 11, text: 'Heard through a telephone: a big old grandfather clock ticking slowly and heavily in a quiet room, one person close to the phone breathes in as if about to speak, then the call ends with a click. No words, no music' },
];

// Used unless a Suno song with the same name is put in public/audio/story/.
export const music = [
  { file: 'm-lobby', seconds: 120, prompt: 'Instrumental warm lounge jazz for a snowy Christmas evening, brushed drums, upright bass, warm piano, clarinet, cosy and slightly mysterious, 90 bpm, steady volume so it can loop' },
  { file: 'm-search', seconds: 150, prompt: 'Instrumental playful detective music, pizzicato strings, bass clarinet, celesta, soft brushes, light sleigh bells, curious and sneaky, 105 bpm, steady volume so it can loop, not too busy so people can talk over it' },
  { file: 'm-secrets', seconds: 150, prompt: 'Instrumental slow film noir mystery, low strings, muted trumpet far away, sparse piano, ticking rhythm, celesta, tense but beautiful, 70 bpm, steady volume so it can loop, quiet enough to talk over' },
  { file: 'm-finale', seconds: 120, prompt: 'Instrumental warm orchestral Christmas finale, starts with solo celesta, grows with strings, choir without words, bells and harp, emotional and joyful, ends softly' },
];

// ElevenLabs voices, also used for live answers (voiceId in game.js).
export const voices = {
  narrator: 'BNgbHR0DNeZixGQVzloa', // David, old British storyteller
  alma: 'Xb7hH8MSUJpSbSDYk0k2', // Alice, clear and British
  bruno: '0dPqNXnhg2bmxQv1WKDp', // Oxley, warm grandpa
  greta: 'XrExE9yKIg1WjnnlVkGX', // Matilda
  odette: 'pFZP5JQG7iQjIQuC4Bku', // Lily, velvety and British
  pip: 'TX3LPaxmHKxFdv7VOQHJ', // Liam, young and energetic
  mum: 'lFCOuzIb9hJoQutHWXC0', // Maria, warm and Filipino
  viktor: 'JBFqnCBsd6RMkjVDRZzb', // George, warm and theatrical
};
