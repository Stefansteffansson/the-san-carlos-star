// SPOILERS. What the players' phones receive. Only the server reads this file.
// Format: see story/README.md. Nothing here is needed to solve the mystery.

const img = (name) => `images/story/${name}`;
const snd = (name) => `audio/story/${name}.mp3`;
const who = (id, name, role, n) => ({ id, name, role, image: img(`p${n}.jpg`), characterId: id });

export default {
  sounds: { ring: snd('fx-ring'), text: snd('fx-text'), shutter: snd('fx-shutter') },

  // characterId: the same person as in game.js, so players can write back.
  contacts: [
    who('alma', 'Professor Alma Winter', 'Astronomer', 1),
    who('bruno', 'Bruno Berg', 'Cook', 2),
    who('greta', 'Greta Holm', 'Caretaker', 3),
    who('odette', 'Odette Frost', 'Plans the party', 4),
    who('pip', 'Pip Santos', 'Student', 5),
    who('viktor', 'Viktor Vale', 'Singer', 6),
    { id: 'mum', name: "Pip's mum", role: 'San Carlos, Negros' },
    { id: 'house', name: 'The neighbours', role: 'Group chat' },
    { id: 'unknown', name: 'Unknown number', role: '' },
  ],

  // after: seconds since the step began. to 'one': one phone only. to 'first':
  // all phones ring, and the first to answer gets the call. Both are shown to
  // everybody shareAfter seconds later.
  events: [
    {
      id: 'x0', step: 0, after: 20, type: 'text', from: 'house', to: 'all',
      messages: [
        { text: 'Welcome! This is your phone for tonight. Keep this page open, and keep the sound on.' },
        { text: 'If somebody calls, answer. If you miss it, there is a voicemail. And if you hear something that nobody else heard, tell the others. Or make them beg first.' },
      ],
    },

    // 1. Five minutes of darkness
    {
      id: 'k1', step: 1, after: 90, type: 'call', from: 'greta', to: 'first', shareAfter: 90, voice: snd('k1'),
      text: 'This is Greta, the caretaker. The lights work again. You are welcome. I have checked the glass roof, and it does not leak. But the presents under the tree are wet. I do not like that. Water always comes from somewhere. That was all. Goodbye.',
    },
    {
      id: 'k2', step: 1, after: 150, type: 'call', from: 'viktor', to: 'one', shareAfter: 180, voice: snd('k2'),
      text: 'Good evening. Viktor Vale. Yes, that one. Listen, this stays between us. When the lights went out, somebody screamed. Very high, very long. People say it was a lady. It was not a lady. It was me. But I want you to know that it was perfectly in tune.',
    },
    {
      id: 'x1', step: 1, after: 180, type: 'text', from: 'pip', to: 'one', shareAfter: 180,
      messages: [
        { text: 'Hi! Sorry! Is this the detectives?' },
        { text: 'There was water on the floor under the tree. Not after the lights went out. BEFORE. When we sang the carols.' },
        { text: 'I thought I had spilled the flower water, so I dried it and told nobody. Please do not tell Greta. Sorry!' },
      ],
    },
    {
      id: 'k3', step: 1, after: 240, type: 'call', from: 'bruno', to: 'one', shareAfter: 180, voice: snd('k3'),
      text: 'Hello? It is Bruno. I must tell somebody, or I will explode. The darkness was me! I had six ovens on at the same time, and then, puff, no more light. I am not a thief. I am only a man who loves ovens. If you tell the others, no dessert for you.',
    },
    {
      id: 'x2', step: 1, after: 270, type: 'text', from: 'unknown', to: 'one', shareAfter: 180,
      messages: [
        { text: 'Everybody talks about the five dark minutes. That is what people remember.' },
        { text: 'Look at the ribbon again. It is the only one here who tells the truth.' },
      ],
    },
    {
      id: 'x3', step: 1, after: 330, type: 'text', from: 'house', to: 'all',
      messages: [
        { text: 'Pip: Somebody took a photo when it was dark! Is it evidence?', image: img('g5.jpg') },
        { text: 'Bruno: It is evidence that somebody ate my dessert.' },
        { text: 'Greta: It is evidence that somebody cannot take photos.' },
      ],
    },

    // 2. The wrong five minutes
    {
      id: 'x4', step: 2, after: 75, type: 'text', from: 'pip', to: 'all',
      messages: [
        { text: 'Me again, sorry! The camera for the party website is mine. It takes photos all by itself.' },
        { text: 'I pointed it at the big mirror, because it looks more artistic. Is that a problem?' },
      ],
    },
    {
      id: 'k4', step: 2, after: 130, type: 'call', from: 'alma', to: 'one', shareAfter: 180, voice: snd('k4'),
      text: 'Professor Winter speaking. This is embarrassing, so I will say it once. Two days ago, somebody pushed a note under my door. No name. It asked how to make ice as clear as glass. A lovely question! So I wrote a full answer and left it on the board by the lift, where anybody could take it. I have helped a thief. With footnotes.',
    },
    {
      id: 'x5', step: 2, after: 220, type: 'text', from: 'unknown', to: 'one', shareAfter: 150,
      messages: [
        { text: 'So you have found out what it was. Good. I hoped you would.' },
        { text: 'Now look at the clocks. One of them has been looking in the mirror.' },
      ],
    },
    {
      id: 'x6', step: 2, after: 300, type: 'text', from: 'bruno', to: 'all',
      messages: [
        { text: 'You cannot think without food. Look at them. Ninety-six, and every one is beautiful.', image: img('g2.jpg') },
        { text: 'Ninety-five. I was hungry.' },
      ],
    },

    // 3. Everybody lies a little
    {
      id: 'k5', step: 3, after: 80, type: 'call', from: 'mum', to: 'first', shareAfter: 90, voice: snd('k5'),
      text: 'Hello? Hello! Is this the detectives? This is Pip\'s mum, in San Carlos. Here it is seven hours later than in Sweden, but nobody is sleeping, because my brother has the karaoke machine. I wrote you a message about my boy. If you do not have it yet, keep looking for those little cards. He is a good boy. He says sorry too much, but he is a good boy. And find my mother\'s star!',
    },
    {
      id: 'x7', step: 3, after: 180, type: 'text', from: 'viktor', to: 'one', shareAfter: 180,
      messages: [
        { text: 'A question for a friend. How much tape is normal for one present?', image: img('g3.jpg') },
        { text: 'Forget that you saw this. I was in the music room. I was singing.' },
      ],
    },
    {
      id: 'x8', step: 3, after: 260, type: 'text', from: 'greta', to: 'all',
      messages: [
        { text: 'This is Senator. He looks guilty, but it was only a sausage.', image: img('g1.jpg') },
        { text: 'People are harder. With people, I look at the snow.' },
      ],
    },
    {
      id: 'k6', step: 3, after: 340, type: 'call', from: 'odette', to: 'one', shareAfter: 180, voice: snd('k6'),
      text: 'Hello, it is Odette. I only wanted to hear how you are. Have you eaten? Is it warm enough? You are working so hard for us. If you find something, you will tell me, won\'t you? No. Wait. Do not tell me. Tell everybody. That is better.',
    },

    // 4. The door to the gallery
    {
      id: 'x9', step: 4, after: 80, type: 'text', from: 'alma', to: 'one', shareAfter: 150,
      messages: [
        { text: 'Jupiter, from my balcony. He is my only witness.', image: img('g4.jpg') },
        { text: 'Before you ask: no, this proves nothing. You can photograph a planet on any evening. I would not believe me either.' },
      ],
    },
    {
      id: 'x10', step: 4, after: 140, type: 'text', from: 'bruno', to: 'one', shareAfter: 150,
      messages: [
        { text: 'I do not want to talk about people. I only talk about wine.' },
        { text: 'For many years Odette bought the good wine for this party. This year, the cheap one. I asked why. She said that winters are expensive.' },
        { text: 'It worries me. Eat something.' },
      ],
    },
    {
      id: 'k7', step: 4, after: 210, type: 'call', from: 'unknown', to: 'all', voice: snd('k7'),
      text: '(Nobody speaks. You hear something ticking, slow and heavy, and somebody who breathes in, as if to say something. Then the call ends.)',
    },
    {
      id: 'x11', step: 4, after: 270, type: 'text', from: 'unknown', to: 'one', shareAfter: 120,
      messages: [
        { text: 'I am sorry. I wanted to say it, but I could not.' },
        { text: 'The gallery door is not broken. This was a very polite thief.' },
      ],
    },

    // 5. The person who asked for help
    {
      id: 'x12', step: 5, after: 75, type: 'text', from: 'unknown', to: 'all',
      messages: [
        { text: 'The unknown number was me. I am sorry for all the mystery.' },
        { text: 'I could not say it, so I sent you small pieces, and hoped that you were clever. You were. Odette' },
      ],
    },
    {
      id: 'x13', step: 5, after: 140, type: 'text', from: 'house', to: 'all',
      messages: [
        { text: 'Pip: Is she all right? Should I bring her a bun?' },
        { text: 'Bruno: Bring her four.' },
        { text: 'Greta: I will bring the dog.' },
      ],
    },

    // 6. Midnight
    {
      id: 'k8', step: 6, after: 95, type: 'call', from: 'mum', to: 'first', shareAfter: 45, voice: snd('k8'),
      text: 'I can see it! Pip is holding up the phone, and I can see my mother\'s star! Oh, look at all the colours. Everybody here is standing in front of the screen, and my brother has stopped singing. That never happens. Thank you, all of you. Maayong Pasko! Merry Christmas! And come and visit us. There is always room for one more.',
    },
    {
      id: 'x14', step: 6, after: 160, type: 'text', from: 'viktor', to: 'all',
      messages: [{ text: 'Your present is outside your door. You cannot open it without a knife. Merry Christmas.' }],
    },
    {
      id: 'x15', step: 6, after: 200, type: 'text', from: 'house', to: 'all',
      messages: [
        { text: 'Greta: Case closed. One photo with everybody in it, please. Then I turn off the lights. On purpose, this time.' },
      ],
    },
  ],
};
