// A tiny story for tests. It has nothing to do with the real mystery.
export default {
  lang: 'en',
  title: 'Test story',
  steps: [
    { title: 'Lobby', text: 'Waiting.' },
    {
      title: 'First', text: 'FUTURE one',
      talk: 'SECRET talk',
      gate: { question: 'Colour?', type: 'text', accept: ['Dark Red'], wrong: { default: 'Nope' }, hints: ['HINT a', 'HINT b'] },
    },
    {
      title: 'Second', text: 'FUTURE two',
      gate: {
        question: 'Who?', type: 'choice', options: [{ id: 'cat', label: 'Cat' }, { id: 'dog', label: 'Dog' }],
        accept: ['dog'], wrong: { default: 'No', cat: 'WRONGCAT' }, hints: [],
      },
    },
    { title: 'End', text: 'FUTURE end' },
  ],
  clues: [
    { id: 'c1', step: 1, code: 'Snow-1', title: 'Card', text: 'HIDDEN card' },
    { id: 'c2', step: 1, title: 'Open', text: 'HIDDEN open' },
  ],
  characters: [
    { id: 'elf', name: 'Elf', role: 'Helper', intro: 'Hi', persona: 'SECRET', voiceId: 'v', fallback: ['one', 'two'] },
  ],
  photoTasks: [{ id: 'p1', step: 1, title: 'Red', text: 'Find red', criteria: 'CRITERIA', success: 'Fine' }],
  sounds: {},
  phone: {
    contacts: [{ id: 'elf', name: 'Elf', role: 'Helper', characterId: 'elf' }, { id: 'anon', name: 'Unknown number' }],
    events: [
      { id: 'e1', step: 1, after: 0, type: 'text', from: 'elf', to: 'all', messages: [{ text: 'Hello all' }, { text: 'Look', image: '/test.svg' }] },
      { id: 'e2', step: 1, after: 0, type: 'text', from: 'anon', to: 'one', shareAfter: 60, messages: [{ text: 'WHISPER2' }] },
      { id: 'e3', step: 1, after: 3, type: 'call', from: 'elf', to: 'first', shareAfter: 60, text: 'CALLWORDS' },
      { id: 'e4', step: 1, after: 0, type: 'text', from: 'anon', to: 'one', shareAfter: 60, messages: [{ text: 'WHISPER4' }] },
      { id: 'e5', step: 1, after: 600, type: 'call', from: 'anon', to: 'all', text: 'LATEWORDS' },
      { id: 'e6', step: 2, after: 2, type: 'call', from: 'anon', to: 'one', shareAfter: 60, text: 'WHISPER6' },
    ],
    sounds: {},
  },
  suspectBoard: true,
};
