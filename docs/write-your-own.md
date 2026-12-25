# Write your own mystery

This page has no spoilers. It describes the format, so that you can write a new story without changing the code.

The easiest start is [`test/story.js`](../test/story.js), a complete story of 40 lines. Run it with `npm run dev:test`, change it and restart the server. When it works, put your own story in `story/game.js` (the mystery) and `story/phone.js` (calls and texts).

## `story/game.js`

| Field | What it is |
| --- | --- |
| `lang` | `en` or `sv`: the language of the buttons and of the AI answers |
| `title` | The name of the game |
| `front` | Optional. A heading that the main screen shows only after the door code |
| `sounds` | Short effects: `join`, `clue`, `wrong`, `right`, `chapter`, `finale` |
| `suspectBoard` | `true` lets players mark suspects |
| `steps` | The chapters, in order. The first is the lobby and the last is the ending |
| `clues` | Clues, with or without a paper card |
| `characters` | The people that players can question |
| `photoTasks` | Things to photograph |

`step` always means the number of a chapter, where 0 is the lobby. Pictures and sounds are paths inside `public/`.

**A chapter** has `title` and `text`, and can have `image`, `voice`, `music` and `video`. `say` is the text for the recorded voice when it differs from `text`. `talk` tells the AI characters what is known now. All chapters except the first and the last need a `gate`:

```js
gate: {
  question: 'Which colour was the door?',
  type: 'text',                       // or 'choice', with options: [{ id, label, image }]
  accept: ['dark red', 'mörkröd'],    // capitals, spaces, accents and punctuation do not matter
  wrong: { default: 'Look again.' },  // for a choice, also one reply per id
  hints: ['A small push', 'A bigger push', 'Nearly the answer'],
}
```

**A clue** has `id`, `step`, `title`, `text` and maybe `image`. Without `code`, everybody gets it when the chapter begins. With `code`, it needs a paper card with that word. Cards count in any order: a card gives the next free clue of the chapter, whatever word is on it. So never let a word on a card hint at its clue. Change the words in `docs/cards.html` too, and print it.

**A character** has `id`, `name`, `role`, `step`, `image`, `intro`, `persona` and `fallback`. `persona` is what the AI knows. `fallback` is a list of prepared answers for when there is no AI. `introVoice` (a recording) and `voiceId` (an ElevenLabs voice) are optional.

**A photo task** has `id`, `step`, `title`, `text`, `criteria` (what the AI should accept) and `success` (the reply without AI).

## `story/phone.js`

`contacts` lists who can call or write: `id`, `name`, `role`, `image`, and `characterId` if players can write back. Each entry in `events` is one call or one group of texts:

```js
{ id: 'k1', step: 1, after: 90, type: 'call', from: 'greta', to: 'first', shareAfter: 90, text: '...', voice: '...' }
{ id: 'x1', step: 1, after: 180, type: 'text', from: 'pip', to: 'one', messages: [{ text: '...', image: '...' }] }
```

- `after`: seconds after the chapter began.
- `to`: `all`, `one` (one phone only) or `first` (every phone rings, and the first to answer gets the call).
- `shareAfter`: seconds until a private call or text is shown to everybody.

## Good to know

- **Never put the solution in a `persona`.** A clever player can talk it out of the AI. Give each character only what that person would really know.
- Everything in `public/` can be read by the players, so keep answers out of the file names there.
- Make sure that the mystery can be solved if a player misses a call.
- Personas and photos go to Google, and recorded texts go to ElevenLabs. Leave out home addresses and other private things.
- `story/check.js` tests this story, so its section about who did it must be rewritten for yours. `story/play.js` also expects six cards and some of the names.
- `scripts/make-media.js` can make pictures, voices, effects and music from `story/media.js` with your own keys. It costs money and skips files that already exist.
