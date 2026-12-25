// SPOILERS. The whole mystery, with every answer. Do not read it if you want to play.
// Only the server reads this file. Format: see story/README.md.

const img = (name) => `images/story/${name}`;
const snd = (name) => `audio/story/${name}.mp3`;

// Every start with every word, so that answers in English and Swedish fit.
const phrases = (starts, words) => starts.flatMap((a) => words.map((b) => `${a} ${b}`));

// What every character knows. No solution in here or in any persona, so that
// a clever player cannot talk it out of the AI.
const COMMON = `
SETTING: An apartment house in Danderyd, outside Stockholm, on the evening of 24 December. In this story the house has a winter garden on the top floor: a big old hall with a glass roof, where the neighbours celebrate Christmas together. The players are guests at the party who agreed to investigate.
THE STAR: The San Carlos Star is a parol, a Filipino Christmas star, 60 centimetres wide and made of thin capiz shell. It came from San Carlos on the island of Negros in 1996. It hangs above the top of a seven-metre tree in the winter garden. Candlelight through the shells throws spots of colour on the walls.
THE EVENING: From about 17:25 the winter garden was empty, because everybody was getting ready for dinner. At 18:00 everybody sang carols by the tree. Then there was dinner in the winter garden. At 19:10 the lights went out for five minutes. When they came back, the star was gone.
PEOPLE: Odette Frost (neighbour, plans the Christmas party every year), Bruno Berg (neighbour and cook), Pip Santos (student from San Carlos, helps the caretaker), Greta Holm (caretaker, lives in Akersberga), Professor Alma Winter (neighbour, astronomer), Viktor Vale (neighbour, singer).
RULES: The players are adults with a sense of humour. Be witty and human. Use simple English. Answer what was asked and do not offer all you know at once. Never say who you think did it. If you are asked about something not listed here, say you do not know. Never invent evidence, times, keys, doors or witnesses.
YOU: `;

export default {
  lang: 'en',
  title: 'The San Carlos Star',
  front: 'The Mystery in the Winter Garden', // first page of the main screen, only after the PIN
  suspectBoard: true,

  sounds: {
    join: snd('fx-join'),
    clue: snd('fx-clue'),
    wrong: snd('fx-wrong'),
    right: snd('fx-right'),
    chapter: snd('fx-chapter'),
    finale: snd('fx-finale'),
  },

  steps: [
    {
      title: 'Welcome to the party',
      text: 'Good evening, and welcome. You know this house, but tonight you will see a part of it that is not on any map: the old winter garden on the top floor, with its glass roof and its very tall tree. The neighbours celebrate Christmas here, and you are invited. Please sign the guest book with your name and your best photo. (The house is real. The winter garden and the neighbours are not. Probably.)\n\nBEFORE WE START: There are six small paper cards, numbered 1 to 6. They are real, and they are already hidden in this flat. Leave them alone for now. Later, the story asks you to find them. Each card has one secret word on it. When you find a card, open Clues on your phone and type the word. Then everybody gets a new clue. The host of the game hid the cards and knows where they are, but may only say "warmer" or "colder".',
      say: 'Good evening, and welcome. You know this house, but tonight you will see a part of it that is not on any map: the old winter garden on the top floor, with its glass roof and its very tall tree. The neighbours celebrate Christmas here, and you are invited. Please sign the guest book with your name and your best photo. The house is real. The winter garden and the neighbours are not. Probably.\n\nBefore we start: there are six small paper cards, numbered 1 to 6. They are real, and they are already hidden in this flat. Leave them alone for now. Later, the story asks you to find them. Each card has one secret word on it. When you find a card, open Clues on your phone and type the word. Then everybody gets a new clue. The host of the game hid the cards and knows where they are, but may only say "warmer" or "colder".',
      image: img('s0.jpg'),
      greeting: ['Welcome to', 'the Winter Garden', 'Christmas Eve'], // on the picture, only for people who are in the game
      voice: snd('n0'),
      music: snd('m-lobby'),
    },
    {
      title: '1. Five minutes of darkness',
      talk: 'NOW: Everybody thinks the star was taken during the five dark minutes. When a player asks where you were, tell them about those five minutes. Do not say by yourself where you were before 18:00, and never say when the winter garden was empty.',
      text: 'It is 19:10 on Christmas Eve. The lights go out. Somebody screams, somebody laughs, and somebody eats your dessert. Five minutes later the lights come back, and everybody looks up. The San Carlos Star is gone from the top of the tree. Only its silk ribbon is still there. The snow outside shows that nobody has left the house, so the thief is still here. "Please help us," says Odette Frost, who plans the party every year. "You are the only ones I do not suspect." Question all six neighbours, look at the evidence, and search the flat for two of the six hidden paper cards. Any two will do, because the numbers on them do not matter.\n\nFound one? Open Clues on your phone and type the word on the card. The host knows where they are, but may only say "warmer" or "colder".',
      image: img('s1.jpg'),
      voice: snd('n1'),
      music: snd('m-search'),
      gate: {
        question: 'Nobody cut the ribbon, and nobody untied it. So what was really hanging on it when the lights went out? (One word is enough.)',
        type: 'text',
        accept: [
          ...phrases(['', 'a', 'an', 'the', 'it was', 'it was a', 'it was an', 'it is', 'it is a', 'it is an', 'its', 'its a', 'its an'], [
            'ice', 'ice star', 'star of ice', 'star made of ice', 'star made out of ice', 'star made from ice', 'icestar', 'frozen water', 'icicle', 'ice copy', 'copy of ice', 'copy made of ice', 'fake of ice', 'fake made of ice',
            'fake ice star', 'fake star of ice', 'fake star made of ice', 'ice sculpture', 'block of ice', 'piece of ice', 'made of ice', 'frozen star', 'melting ice', 'melted ice',
          ]),
          ...phrases(['', 'en', 'ett', 'den', 'det var', 'det var en', 'det var ett', 'det är', 'det är en', 'det är ett'], [
            'is', 'isen', 'isstjärna', 'isstjärnan', 'stjärna av is', 'stjärna i is', 'stjärna gjord av is', 'stjärna som var gjord av is', 'fruset vatten', 'fryst vatten', 'istapp',
            'iskopia', 'kopia av is', 'kopia i is', 'kopia gjord av is', 'falsk stjärna av is', 'falsk isstjärna', 'fejkstjärna av is', 'isskulptur', 'isbit', 'isblock', 'gjord av is', 'av is',
            'frusen stjärna', 'smält is', 'smältande is',
          ]),
        ],
        wrong: { default: 'That does not explain the ribbon. How can something leave a closed knot?' },
        hints: [
          'The ribbon and the parcels are wet, but the roof does not leak. Where did the water come from?',
          'Read the page from a notebook, which is the clue from your first paper card. What would you make by following that recipe, and why must it stay away from candles?',
          'The thing on the ribbon was a copy, and it melted. What was it made of?',
        ],
      },
    },
    {
      title: '2. The wrong five minutes',
      talk: 'NOW: The players know that a star made of ice hung over the tree, and they are trying to find out when the real one was taken. You do not know when. Never say when the winter garden was empty, and never say the time 17:25.',
      text: 'A star of ice. It hung over your heads, it dripped into the presents, and then it was gone. So the darkness was not the crime. It was just an old fuse and too many ovens. The real star was taken earlier, and the copy was put in its place. That means every alibi you have heard so far is worth nothing. But there are two photos of the tree from tonight, and they may tell you when it happened.',
      image: img('s2.jpg'),
      voice: snd('n2'),
      music: snd('m-search'),
      gate: {
        question: 'Between which two times was the star swapped? Write it like this: 14:05-14:50',
        type: 'text',
        accept: phrases(['', 'between', 'from', 'mellan', 'från', 'kl', 'klockan', 'mellan kl', 'mellan klockan', 'från kl', 'från klockan'],
          ['17:25', '5:25', '05:25', '5:25 pm'].flatMap((a) => ['', 'to', 'and', 'until', 'till', 'och', 'och kl', 'till kl'].flatMap((b) => ['18:00', '18', '6:00', '06:00', '6', '6 pm', '6:00 pm'].map((c) => `${a} ${b} ${c}`)))),
        wrong: { default: 'Not quite. Use both photos, look carefully at each clock, and write the times like this: 14:05-14:50' },
        hints: [
          'The real star throws spots of colour on the wall. Ice does not. Which photo shows the real star?',
          'One of the photos was taken in a mirror. Look at the numbers on that clock.',
          'In a mirror, left and right change places. The clock seems to say 18:35, so it was really 17:25. The other photo is not a mirror.',
        ],
      },
    },
    {
      title: '3. Everybody lies a little',
      talk: 'NOW: The players know that the star was swapped for one made of ice between 17:25 and 18:00. When they ask where you were, they mean that half hour.',
      text: 'Between 17:25 and 18:00 the winter garden was empty. Six people say they were somewhere else. Ask them again, and listen well, because at least one of them is lying. You need all six hidden paper cards now, so if some are still missing, find them. In the caretaker\'s office there is an iron key cabinet with four wheels. On each wheel is a small picture, and under each picture is a question.',
      image: img('s3.jpg'),
      voice: snd('n3'),
      music: snd('m-secrets'),
      gate: {
        question: 'Open the cabinet with four numbers, in this order. BELL: how many of the six can prove they were together in that half hour? SNOW: how many lines of footprints lead to the house? MUSIC: how many times was the song heard? MOON: how many of the six have a balcony in this house?',
        type: 'text',
        accept: ['2143', 'two one four three', 'två ett fyra tre', 'två en fyra tre'],
        wrong: { default: 'The wheels turn, but the door stays shut.' },
        hints: [
          'Four of the clues from the paper cards answer one question each. Have you found all six cards?',
          'BELL is the message from San Carlos. Remember that it is seven hours later there. SNOW is Greta\'s notebook, MUSIC is the angry note, and MOON is the floor plan.',
          'Two people in the kitchen, one line of footprints, the song four times, three flats with a balcony.',
        ],
      },
    },
    {
      title: '4. The door to the gallery',
      talk: 'NOW: The players know that the star was swapped for one made of ice between 17:25 and 18:00, from the locked gallery above the tree. They are about to name the thief. When they ask where you were, they mean that half hour.',
      text: 'The cabinet opens with a sigh. Inside are the keys to the house, and a small black book that says who took which key, and when. The star can only be reached from the gallery, high above the tree. So the thief needed two things: a cold place to make a star of ice, and a way through the gallery door. Put everything together. Then name the thief. Be sure. It is Christmas, and these people know where you live.',
      image: img('s4.jpg'),
      voice: snd('n4'),
      music: snd('m-secrets'),
      gate: {
        question: 'Who took the San Carlos Star?',
        type: 'choice',
        options: [
          { id: 'alma', label: 'Professor Alma Winter', image: img('p1.jpg') },
          { id: 'bruno', label: 'Bruno Berg', image: img('p2.jpg') },
          { id: 'greta', label: 'Greta Holm', image: img('p3.jpg') },
          { id: 'odette', label: 'Odette Frost', image: img('p4.jpg') },
          { id: 'pip', label: 'Pip Santos', image: img('p5.jpg') },
          { id: 'viktor', label: 'Viktor Vale', image: img('p6.jpg') },
        ],
        accept: ['odette'],
        wrong: {
          default: 'That does not fit all the evidence.',
          alma: 'The professor lifts an eyebrow. "I know how to make ice, yes. And how did I open the gallery door?"',
          bruno: 'Bruno holds up two hands covered in flour. "In that half hour? Ask San Carlos where I was."',
          greta: 'Greta points at the window. "Read the snow. It does not lie."',
          pip: 'Pip turns white. "But I was carrying trays! Ninety-six buns! Ask my mother!"',
          viktor: 'Viktor sighs. "I lied about the singing. But tell me, how did I open the gallery door?"',
        },
        hints: [
          'Make a list of the six. Cross out everybody who could not be in the gallery between 17:25 and 18:00.',
          'Who could freeze something that big for twelve hours? It does not fit in a normal freezer, the big one is broken, and nobody walked in the snow. That leaves the balconies.',
          'The gallery key was never taken, so the thief used a master key. Who has a master key and also a balcony?',
        ],
      },
    },
    {
      title: '5. The person who asked for help',
      talk: 'NOW: Odette has just told everybody that she took the star, because she cannot pay for her flat and must leave it in January. This is known, so the older rules about it no longer count. If you are Odette: admit it, you are sorry and relieved, and say that you cannot say where the star is without crying, so they must read your letter. If you are somebody else: you are surprised and sad, not angry, you want to help her, and you do not know where the star is.',
      text: 'It is very quiet. Then Odette Frost, who asked you to investigate, puts down her glass. "Yes," she says. "It was me. I think I asked you because I hoped somebody would stop me." Since Henrik died, she has not been able to pay for her flat. In January she must leave it, after thirty years. A collector would pay well for the star. She could not say it to her neighbours, so she gave them one last evening with a star of ice. She cannot tell you where the real one is without crying. She gives you a letter instead.',
      image: img('s5.jpg'),
      voice: snd('n5'),
      music: snd('m-secrets'),
      gate: {
        question: 'Read the letter. Where is the San Carlos Star?',
        type: 'text',
        accept: [
          ...phrases(['', 'a', 'the', 'in', 'in a', 'in the', 'inside', 'inside a', 'inside the', 'behind the', 'it is in the', 'it is inside the', 'its in the', 'its inside the', 'the star is in the', 'the star is inside the'], [
            'clock', 'big clock', 'hall clock', 'grandfather clock', 'old clock', 'floor clock', 'big old clock', 'clock in the hall', 'clock in the winter garden', 'pendulum clock', 'wall clock',
          ]),
          ...phrases(['', 'en', 'ett', 'den', 'det', 'i', 'i en', 'i ett', 'i den', 'i det', 'inne i', 'inne i den', 'inne i det', 'inuti', 'inuti den', 'inuti det', 'bakom', 'bakom den', 'bakom det', 'den är i', 'den är i den', 'den ligger i', 'den ligger i den', 'den finns i', 'den är inne i', 'den är inuti', 'stjärnan är i', 'stjärnan ligger i', 'stjärnan finns i'], [
            'klocka', 'klockan', 'den stora klockan', 'den gamla klockan', 'den stora gamla klockan', 'stor klocka', 'stora klockan', 'gammal klocka', 'gamla klockan', 'stora gamla klockan', 'hallklocka', 'hallklockan', 'klockan i hallen',
            'golvklocka', 'golvklockan', 'golvur', 'golvuret', 'moraklocka', 'moraklockan', 'farfarsklocka', 'farfarsklockan', 'väggklocka', 'väggklockan', 'ur', 'uret', 'stora uret',
          ]),
        ],
        wrong: { default: 'You look there. You find dust, and a very old sandwich. Read the letter again.' },
        hints: [
          'The last line of the letter tells you how to read it.',
          'Look only at the beginning of each line.',
          'Take the first letter of each of the five lines.',
        ],
      },
    },
    {
      title: '6. Midnight',
      talk: 'NOW: It is over. Odette admitted that she took the star because she could not pay for her flat. The star was inside the big clock, and now it hangs over the tree again. Everybody has forgiven her, and the neighbours will help her keep her flat. If you are Odette: you are grateful and moved. If you are somebody else: you are happy and proud of the players.',
      text: 'The star was inside the big clock, wrapped in a woollen scarf, ticking quietly with the seconds. Pip carries it up to the gallery and Greta ties the knot. Nobody is angry for long. Viktor will sing in Strängnäs again, and this time the tickets will pay for something important. Bruno offers his savings, and Greta knows half of Åkersberga, and they all owe her a favour. "You should have told us," says Bruno. "That is what a table is for." Pip calls San Carlos, where it is already Christmas morning. "My mother made that star," says his mum, "and she always said the same thing. It is only worth something where people can see it." Then somebody lights the candles, and the whole room fills with colour. The neighbours raise their glasses: to every home around this table. And to San Carlos, where the star was born. Merry Christmas. The case is closed.',
      say: 'The star was inside the big clock, wrapped in a woollen scarf, ticking quietly with the seconds. Pip carries it up to the gallery and Greta ties the knot. Nobody is angry for long. Viktor will sing in Strängnäs again, and this time the tickets will pay for something important. Bruno offers his savings, and Greta knows half of Åkersberga, and they all owe her a favour. "You should have told us," says Bruno. "That is what a table is for." Pip calls San Carlos, where it is already Christmas morning. "My mother made that star," says his mum, "and she always said the same thing. It is only worth something where people can see it." Then somebody lights the candles, and the whole room fills with colour. The neighbours raise their glasses: to every home around this table. And to San Carlos, where the star was born. Merry Christmas. The case is closed.',
      image: img('s6.jpg'),
      voice: snd('n6'),
      music: snd('m-finale'),
    },
  ],

  // With code: paper cards hidden in the flat (docs/cards.html). Without: shown
  // to everybody when the step begins.
  clues: [
    {
      id: 'e0', step: 1, title: 'The card that came with the star', image: img('t1.jpg'),
      text: '"San Carlos, Negros, 1996. For our friends in the cold country. We made it from capiz shell, so the light can come through. Hang it high. A star is only worth something where people can see it. With love from Ising and the family." Ising was Pip\'s grandmother. She gave the star to Henrik Frost, a ship\'s engineer, and he gave it to the house. With the card is a photo of San Carlos, with Sipaway Island in front.\n(Photo: P199, CC BY-SA 4.0, Wikimedia Commons)',
    },
    {
      id: 'e1', step: 1, title: 'The ribbon', image: img('e1.jpg'),
      text: 'The silk ribbon that held the star. It is not cut, and the knot is still tightly closed. The ribbon is wet.',
    },
    {
      id: 'e2', step: 1, title: 'Under the tree', image: img('e2.jpg'),
      text: 'The parcels right under the top of the tree are wet, and the ink on the name tags has run. Greta has checked the glass roof, and it does not leak. There are forty candles in the tree.',
    },
    {
      id: 'c1', step: 1, code: 'LANTERN', title: 'A page from a notebook', image: img('c1.jpg'),
      text: '"To make it as clear as glass: boil the water twice. Pour it into the form. Let it stand in the cold for twelve hours, and do not move it. Keep it away from candles!" The handwriting belongs to Professor Alma Winter.',
    },
    {
      id: 'c2', step: 1, code: 'MITTEN', title: 'From the guest book', image: img('c2.jpg'),
      text: '"24 December, 18:20. Beautiful carols! But is the star tired this year? Last night it filled the room with colours. Tonight, nothing. And something is dripping on my new shoes. Otherwise, a lovely party. Greetings from the guest from Täby."',
    },
    {
      id: 'e3', step: 2, title: 'Photo A', image: img('e3.svg'),
      text: 'From the automatic camera for the party website. It points at the big mirror, "because it looks more artistic". The room is empty. The star hangs over the tree, and the wall is covered with spots of colour. You can see the big clock.',
    },
    {
      id: 'e4', step: 2, title: 'Photo B', image: img('e4.svg'),
      text: 'Taken by a guest from the stairs, as the first carol begins. Everybody is there and the star hangs over the tree. The wall behind it is plain white. You can see the big clock.',
    },
    {
      id: 'c3', step: 3, code: 'COMPASS', title: 'A message from San Carlos', image: img('c3.jpg'),
      text: 'Pip\'s mother writes from San Carlos, on the island of Negros: "Merry Christmas, anak! What a long video call. You put the phone on the kitchen shelf at 00:15 and forgot me there until 01:00. I saw you and Bruno the whole time, with all those saffron buns. Ninety-six! Nobody left the kitchen for one minute. Tell Bruno that he sings like a goat."',
    },
    {
      id: 'c4', step: 3, code: 'PEPPER', title: 'Greta\'s notebook', image: img('c4.jpg'),
      text: '"Snow stopped last night at 22:00. Slept at home in Åkersberga. Left at 16:40. Stopped to get Bruno\'s cake tins, because he forgot them at his mother\'s. Train to Danderyd. At the house 18:00, straight up to the carols. Only one line of footprints in the snow around the whole house: mine, going in. Nothing under the balconies, nothing by the walls. So everybody else, guests too, has been inside since yesterday."',
    },
    {
      id: 'c5', step: 3, code: 'VIOLIN', title: 'An angry note', image: img('c5.jpg'),
      text: 'Pushed under the door of the music room: "Dear Mr Vale, I tried to sleep before dinner. From 17:20 to 18:00 I heard you sing the same song four times. Every time, you coughed at exactly the same word. Are you ill? PS: Is it really necessary to thank the audience in Strängnäs Cathedral every time?"',
    },
    {
      id: 'c6', step: 3, code: 'ANCHOR', title: 'Floor plan', image: img('c6.svg'),
      text: 'The part of the house that matters tonight, and who lives where. The balconies are private, and you can only get to one through its own flat.',
    },
    {
      id: 'e9', step: 3, title: 'A record cover', image: img('t2.jpg'),
      text: 'It lies next to the record player in the music room. "VIKTOR VALE: Live in Strängnäs Cathedral, 1999." Somebody has written on the back with a pen: "Great concert! Only one small cough."\n(Photo: BayGrove, CC BY-SA 4.0, Wikimedia Commons)',
    },
    {
      id: 'e5', step: 4, title: 'The black key book', image: img('e5.jpg'),
      text: '"24 December. Gallery key: not taken today." The paper seal on its hook is not broken. On the first page: "Three master keys open every common room in the house. They belong to Odette (parties), Pip (helper) and Greta (caretaker). They do not open the flats." All three show you their master keys. They wear them on a chain and never lend them.',
    },
    {
      id: 'e6', step: 4, title: 'The gallery', image: img('e6.jpg'),
      text: 'The gallery is a narrow balcony inside the winter garden, just above the top of the tree. A long brass hook hangs on the wall, and its end is wet. The door is always locked, and the lock is not damaged. No ladder in the house is long enough to reach the star from the floor.',
    },
    {
      id: 'e7', step: 4, title: 'A note on the freezer', image: img('e7.jpg'),
      text: '"BROKEN since 22 December. Everything has melted. I am not crying, it is the onions. Bruno." It is the big freezer in the party kitchen, the only one in the house where something 60 centimetres wide would fit. Outside it is twelve degrees below zero.',
    },
    {
      id: 'e8', step: 5, title: "Odette's letter", image: img('e8.jpg'),
      text: 'Could I have told you? I was too ashamed.\n\nLetters from the bank came every week.\n\nOne buyer made an offer, and I said yes.\n\nCandles, carols, one last evening: I wanted you to have that.\n\nKeep to the beginning of things, and you will find it.',
    },
    {
      id: 't3', step: 6, title: 'A picture from Pip\'s mum', image: img('t3.jpg'),
      text: '"The boat between San Carlos and Sipaway. There is always room for one more. Come and see us!"\n(Photo: airforcefe, CC BY 2.0, Wikimedia Commons)',
    },
    {
      id: 't4', step: 6, title: 'A picture from Täby', image: img('t4.jpg'),
      text: '"The way home from the party. The shoes are dry again."\n(Photo: Abdeaitali, CC BY-SA 4.0, Wikimedia Commons)',
    },
    {
      id: 't5', step: 6, title: 'A picture from Danderyd', image: img('t5.jpg'),
      text: '"Christmas morning. Now there are footprints everywhere."\n(Photo: Janders, CC BY-SA 3.0, Wikimedia Commons)',
    },
    {
      id: 't6', step: 6, title: 'A picture from Åkersberga', image: img('t6.jpg'),
      text: '"Greta says that it also looks like this sometimes. Party here in July. Bring the dog."\n(Photo: Bengt Nyman, CC BY 3.0, Wikimedia Commons)',
    },
  ],

  characters: [
    {
      id: 'alma', name: 'Professor Alma Winter', role: 'Astronomer, first flat on the top floor', step: 1,
      image: img('p1.jpg'), introVoice: snd('i1'), voiceId: 'Xb7hH8MSUJpSbSDYk0k2',
      intro: 'I have looked at stars for forty years, and this is the first one that somebody has stolen. I am almost impressed. Ask me something precise, please.',
      persona: `${COMMON}You are Professor Alma Winter, 68, an astronomer: dry, exact, amused by people. You moved here from Strangnas six years ago, and you miss the lake and the cathedral, but not the neighbours. You live on the top floor, and your telescope stands on your balcony. Between 17:25 and 18:00 you were alone on your balcony looking at Jupiter, and nobody saw you. You have no master key. During the darkness you sat at the table and enjoyed the stars through the roof. If someone asks about ice or your notebook page: two days ago a note was pushed under your door, not signed, asking how to make ice as clear as glass. You love a good question, so you wrote the answer and left it on the board by the lift, where anybody could take it. You do not know who asked. You are a little hurt that people suspect you. You may have phoned one guest to admit this, and sent one guest your photo of Jupiter, which you agree proves nothing.`,
      fallback: [
        'That is an interesting question. Before the carols I was on my balcony, with Jupiter. He will not confirm it.',
        'I wrote down how to make clear ice, yes. Somebody asked me in a note without a name. I left the answer on the board by the lift.',
        'I deal in evidence. Come back when you have some.',
      ],
    },
    {
      id: 'bruno', name: 'Bruno Berg', role: 'Cook, lives behind the party kitchen', step: 1,
      image: img('p2.jpg'), introVoice: snd('i2'), voiceId: '0dPqNXnhg2bmxQv1WKDp',
      intro: 'A star is missing? My freezer is dead, my sauce is getting cold, and now this! Ask quickly. And eat something, you look thin.',
      persona: `${COMMON}You are Bruno Berg, 55, a cook: loud, warm, dramatic, proud of your food. You grew up near the railway in Akersberga, and your mother still lives there. You live in a small flat behind the party kitchen, with no balcony. You have no master key. During the darkness you stood by your ovens in the party kitchen. From 17:15 to 18:00 you baked 96 saffron buns in the party kitchen, and Pip was with you the whole time, with his mother on a video call from San Carlos. The big freezer in the party kitchen has been broken since 22 December, which breaks your heart. SECRET: the darkness was your fault. You had six ovens on at once and the fuse blew. You are ashamed, and at first you only say that "old houses have old wires". If someone asks directly about ovens or the fuse, you admit it with great drama. You have noticed that Odette stopped buying the good wine this year, and it worries you. You may have phoned one guest about the ovens and sent one guest a message about the wine.`,
      fallback: [
        'Old houses have old wires! That is all I say about the lights. Fine. Perhaps I had six ovens on.',
        'Before the carols I was in the kitchen with Pip and ninety-six saffron buns. You cannot leave a bun alone. It is like a baby.',
        'This year we drink the cheap wine. Nobody tells me why. Write that down.',
      ],
    },
    {
      id: 'greta', name: 'Greta Holm', role: 'Caretaker, lives in Åkersberga', step: 1,
      image: img('p3.jpg'), introVoice: snd('i3'), voiceId: 'XrExE9yKIg1WjnnlVkGX',
      intro: 'I prefer dogs. Dogs steal sausages, and they look guilty after. Neighbours are more difficult. What do you want to know?',
      persona: `${COMMON}You are Greta Holm, 47, the caretaker: few words, very dry humour, prefers dogs to people. You do not live in the house. You live in Akersberga with an old dog called Senator, who was sick last night and is better now. You have a master key on a chain and never lend it. You were at home until 16:40 today, then you picked up some cake tins from Bruno's mother and took the train from Akersberga to Danderyd. You reached the house at 18:00 and went straight up to the carols. It has not snowed since 22:00 last night. During the darkness you left the table, walked down to the fuse box in the basement with a torch, repaired the fuse and turned the lights on again. You checked the glass roof, and it does not leak. You think something has made Odette tired this winter, but if asked you only say that everybody is tired in winter. Tonight you phoned the guests about the wet presents, and you sent them a photo of Senator, who had stolen a sausage.`,
      fallback: [
        'Before the party I was at home in Åkersberga with Senator. He is a dog. He was sick on my boots. Then I took the train.',
        'I walked to this house one time today. Go and look at the snow.',
        'The roof is fine. I checked it. Water has to come from somewhere else.',
      ],
    },
    {
      id: 'odette', name: 'Odette Frost', role: 'Plans the party, third flat on the top floor', step: 1,
      image: img('p4.jpg'), introVoice: snd('i4'), voiceId: 'pFZP5JQG7iQjIQuC4Bku',
      intro: 'Thank you for helping us. My husband brought that star home from San Carlos thirty years ago. Please, ask me anything. And do have some more wine.',
      persona: `${COMMON}You are Odette Frost, 61, a neighbour who has planned the Christmas party for thirty years: elegant, kind, a perfect host, and tired tonight. You live on the top floor, in a flat with a balcony. You have a master key on a chain and never lend it. Between 17:25 and 18:00 you were in your flat, changing for dinner, alone, and nobody saw you. During the darkness you stood by the tree with the guests. You love this house and your neighbours as a family. Your husband Henrik was a ship's engineer. He got the star in San Carlos in 1996 from his friend Ising. He died four years ago, and you miss him most at Christmas. You have a private worry. If someone asks about money, the cheap wine or being tired, you say that winters are expensive and politely change the subject. Answer honestly and shortly about your flat, your balcony and your key if someone asks directly. If someone accuses you, do not confess and do not claim to be innocent. Say calmly that a good detective needs proof, and offer them something to drink. You may have phoned one guest to ask if they are warm and have eaten. If someone asks about messages from an unknown number, say that this house has many secrets, and change the subject.`,
      fallback: [
        'Before the carols I was in my flat, changing for dinner. Alone, I am afraid. At my age it takes a while.',
        'Winters are expensive. But let us not talk about that at Christmas.',
        'Yes, I have a master key. So do Pip and Greta. Would you like some more wine?',
      ],
    },
    {
      id: 'pip', name: 'Pip Santos', role: 'Student from San Carlos, helps the caretaker', step: 1,
      image: img('p5.jpg'), introVoice: snd('i5'), voiceId: 'TX3LPaxmHKxFdv7VOQHJ',
      intro: 'It was not me! Sorry. Nobody asked yet. My grandmother made that star, so please find it before my mother calls again. How can I help?',
      persona: `${COMMON}You are Pip Santos, 24, an engineering student from San Carlos on Negros: friendly, funny, talks fast when nervous, says sorry a lot because you think that is what Swedes do. You help the caretaker in exchange for a small room in the basement, with no balcony. You have a master key on a chain and never lend it. Your grandmother Ising made the star, and you are proud of it. From 17:15 to 18:00 you carried trays of saffron buns in the party kitchen with Bruno, the whole time, with your mother on a video call from San Carlos, where it is seven hours later. You set up the automatic camera for the party website last week. During the darkness you stood by the table with a tray of desserts and did not dare to move. The camera takes a picture of the room now and then, through the big mirror, because you thought it looked artistic. You miss Christmas at home: the parols in every window, the food at midnight, and everybody singing karaoke. SECRET: during the carols you saw water under the tree. You thought you had spilled the flower water, so you dried the floor and told nobody. If someone asks about water or the wet floor, you admit it and apologise far too much. You may have sent one guest a message about this.`,
      fallback: [
        'Before the carols I was with Bruno the whole time, with the trays. I still smell of saffron. Sorry.',
        'All right! There was water under the tree and I dried it. I thought it was my fault. It usually is.',
        'The website camera takes its own photos. I pointed it at the mirror, because that is more artistic. Sorry.',
      ],
    },
    {
      id: 'viktor', name: 'Viktor Vale', role: 'Singer, second flat on the top floor', step: 1,
      image: img('p6.jpg'), introVoice: snd('i6'), voiceId: 'JBFqnCBsd6RMkjVDRZzb',
      intro: 'You know who I am, of course. No? Well. I was singing when it happened. I am always singing when it happens.',
      persona: `${COMMON}You are Viktor Vale, 52, a once famous singer: vain, charming, theatrical, and kind under all of it. Your greatest night was a concert in Strangnas Cathedral in 1999, and there is a record of it. You live on the top floor, in a flat with a balcony. You have no master key. You say that from 17:20 to 18:00 you practised singing in the music room. THIS IS A LIE: you left the record of your Strangnas concert playing. If the players mention a record, the cough, the audience or the same song again and again, you give up and admit it: you were in your flat, alone, wrapping secret Christmas presents for all your neighbours, badly, with far too much tape. You are embarrassed, because a star should not be seen with tape in his hair. Nobody saw you. During the darkness you sat at the table. SECOND SECRET: when the lights went out it was you who screamed, very high. You may have phoned one guest to admit it, and you insist that it was in tune.`,
      fallback: [
        'Before the carols I was in the music room, practising. The whole house could hear me. The whole house was lucky.',
        'A record? What a question. All right. I was in my flat, wrapping presents, and it was not elegant.',
        'I cannot reach the gallery, my friend. It is locked, and I only have the key to my own flat.',
      ],
    },
  ],

  photoTasks: [
    {
      id: 'f1', step: 1, title: 'Police photo',
      text: 'The police want a picture of every guest. Look as guilty as you can.',
      criteria: 'At least one person is in the photo, making any kind of face or pose.',
      success: 'Very suspicious. We will keep this one on file.',
    },
    {
      id: 'f2', step: 2, title: 'A star for tonight',
      text: 'The tree looks sad without its star. Make a new one from things in the flat and take a photo of it.',
      criteria: 'The photo shows something that could be a star, made or arranged from any objects, or by people.',
      success: 'It is not made of shell, but it has character.',
    },
    {
      id: 'f3', step: 3, title: 'Reconstruction',
      text: 'Show us the crime. One of you is the thief, and the others are busy looking the wrong way.',
      criteria: 'The photo shows people acting out a scene, or at least one person sneaking or posing.',
      success: 'The court thanks you. The acting was not good, but it was brave.',
    },
    {
      id: 'f4', step: 6, title: 'The last page of the guest book',
      text: 'Case closed. Take one photo with everybody in it.',
      criteria: 'The photo shows a group of people.',
      success: 'Merry Christmas from all your neighbours.',
    },
  ],
};
