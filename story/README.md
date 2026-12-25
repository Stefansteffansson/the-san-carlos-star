# Story

**Spoiler warning:** do not read the other files in this folder if you want to play.

To write a new story, see [Write your own mystery](../docs/write-your-own.md).

- `game.js`: the whole mystery. Only the server reads it.
- `phone.js`: the calls, voicemails, texts and secrets that the players' phones get.
- `media.js`: what the pictures, sounds and music should be. `scripts/make-media.js` makes them.
- `draw.js`: draws the three pictures that must be exact (`node story/draw.js`).
- `check.js`: checks that the story is complete and can be solved. It prints no spoilers.
