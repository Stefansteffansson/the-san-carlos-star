# The San Carlos Star

**A Christmas mystery game for a room full of people, their phones and one big screen.**

![The main screen, with a QR code to scan, the house in the snow and a guest book with eight players](docs/images/main-screen.jpg)

It is Christmas Eve. The neighbours are celebrating in the winter garden on the top floor when the lights go out. Five minutes later, the star on top of the tree is gone. Six neighbours have something to hide, and you have about an hour.

🇸🇪 [Kort beskrivning på svenska](#på-svenska)

> **Spoiler warning.** Do you want to play yourself? Then do not open `story/`, `public/images/story/` or `public/audio/story/`. Every answer is in there.

## What you get

- **A main screen** that tells the story with pictures, voices and music. Use a computer, or an iPad mirrored to the TV.
- **A phone for every player**, in the browser. It rings, gets texts and voicemails, and sometimes knows something that nobody else knows. There is nothing to install.
- **Six paper cards** to print and hide in your home.
- **Six suspects to question.** With an AI key they answer freely. Without one they give prepared answers, and you can still solve everything.
- **Photo tasks**, and a guest book with everybody's portrait.

![Four phone screens: the home screen, an incoming call, a suspect and a chat](docs/images/phones.jpg)

Made for about 8 adults or older children who play together in the same home, for about 60 minutes. The host can play too. The game is in simple English, and answers can be given in English or Swedish.

## Try it in five minutes

You need [Git](https://git-scm.com) and [Node.js](https://nodejs.org) 22 or newer. You need no accounts and no keys.

```
git clone https://github.com/Stefansteffansson/the-san-carlos-star.git
cd the-san-carlos-star
npm install
npm run dev
```

1. Open http://localhost:3000/host.html and press **Tap to begin**. The door code is **1234**.
2. Write a name on the door plate and press **Start a new game**.
3. Phones on the same Wi-Fi: open the `Phones:` address from the terminal and enter the game code from the main screen. (The QR code uses the address in your browser. If you open the main screen with the `Phones:` address and `/host.html`, the QR code works too.)

The game is kept in memory, so it is gone when you stop the server.

## Put it online for your own evening

You need free accounts on [GitHub](https://github.com), [Supabase](https://supabase.com) (saves the game) and [Vercel](https://vercel.com) (runs it). Check their current limits and terms.

1. **Supabase:** create a project. Open the SQL editor, paste all of [`supabase/schema.sql`](supabase/schema.sql) and run it. Copy the project URL and the *secret* key (`sb_secret_...`) from the project settings.
2. **Vercel:** press the button. It makes your own copy of this repository and asks for the three values below.

   [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FStefansteffansson%2Fthe-san-carlos-star&project-name=the-san-carlos-star&repository-name=the-san-carlos-star&env=HOST_PIN,SUPABASE_URL,SUPABASE_SECRET_KEY&envDescription=A%20door%20code%20of%20four%20digits%2C%20and%20two%20values%20from%20Supabase&envLink=https%3A%2F%2Fgithub.com%2FStefansteffansson%2Fthe-san-carlos-star%23settings)

3. **Test it:** open `https://<your address>/host.html`, start a game and join with one phone.
4. **Get ready:** follow the [setup guide](docs/README.md) ([one page to print](docs/setup-guide.pdf)) and print [the cards](docs/cards.pdf).

### Settings

Add these in Vercel under Project > Settings > Environment Variables, and deploy again after a change. On your own computer, copy `.env.example` to `.env`.

| Name | Needed | What it does |
| --- | --- | --- |
| `HOST_PIN` | Yes | The door code: exactly four digits. Without it, nobody can start a game |
| `SUPABASE_URL` | Online | The address of your Supabase project |
| `SUPABASE_SECRET_KEY` | Online | The secret key. Never put it in a file that you commit |
| `GEMINI_API_KEY` | No | Free answers from the suspects, comments on photos, and portraits painted in the style of the game |
| `ELEVENLABS_API_KEY` | No | A voice for those free answers. The recorded voices work without it |

### Costs and privacy

- **You pay for your own keys.** The game limits how often the AI is used, but set a spending limit at Google and ElevenLabs too.
- Names, photos and questions are saved in **your** Supabase project. With a Gemini key, photos, names and questions are also sent to Google. With an ElevenLabs key, the answers are sent there. Tell your players.
- Delete the game afterwards: door code, then the small arrow on the door plate, then **Delete**. That removes the players and photos too.

## Build on it

Plain JavaScript in the browser, small serverless functions on Vercel, and Supabase. There is no build step and no framework.

| Folder | What is in it |
| --- | --- |
| `public/` | The pages, styling, pictures and sound. `host.html` is the main screen, `index.html` is the phone |
| `api/` | The two addresses that the pages call |
| `lib/` | The rules (`game.js`), the calls and texts (`phone.js`), the AI services (`services.js`) and storage (`store.js`) |
| `story/` | The mystery itself. **Spoilers** |
| `docs/` | Setup guide, cards, song prompts, photo credits |
| `supabase/` | The database |
| `test/` | Tests, with a tiny story that spoils nothing |

```
npm test               # the rules of the game
npm run dev:test       # play the tiny test story
node story/check.js    # is the mystery complete and solvable? Prints no spoilers
node story/play.js     # plays it from start to finish. Prints no spoilers
```

**Want to write your own mystery?** The story is separate from the code. See [Write your own mystery](docs/write-your-own.md).

## Questions, bugs and ideas

[Open an issue](https://github.com/Stefansteffansson/the-san-carlos-star/issues), without spoilers in the title. This is a hobby project that was made for one family's Christmas, so answers can take a while. See [CONTRIBUTING.md](CONTRIBUTING.md) if you want to change something, and [SECURITY.md](SECURITY.md) for security problems.

## Licence and credits

- **Code: [MIT](LICENSE).** Use it for anything.
- **Story, pictures, voices, sounds and music: [CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/).** Play it, change it and share it with credit, but not for money. This covers the texts in `story/` and `docs/`, `public/images/` and `public/audio/`.
- **Six photos from Wikimedia Commons** (`t1.jpg` to `t6.jpg`) have their own licences: see [the credits](docs/credits.md).
- The game was made with AI tools: Claude (code and story), Gemini (pictures), ElevenLabs (voices and sounds) and Suno (songs). The terms of those services also apply to what they made.

The people and the winter garden are made up.

## På svenska

The San Carlos Star är ett julmysterium för ungefär åtta personer som spelar tillsammans hemma i ungefär en timme. Berättelsen visas på en stor skärm, och allas telefoner ringer och får sms och ledtrådar. Ni letar också efter sex papperskort som värden har gömt. Spelet är på enkel engelska, men ni kan svara på svenska.

📄 [Presentation av spelet på svenska (PDF, 12 sidor)](docs/the-san-carlos-star-presentation.pdf)

Prova på din egen dator med stegen under [Try it in five minutes](#try-it-in-five-minutes). Portkoden är 1234. För en riktig spelkväll lägger du upp en egen kopia med Supabase och Vercel, se [Put it online](#put-it-online-for-your-own-evening). Vill du spela själv? Öppna då inte mappen `story`, för där finns lösningen.
