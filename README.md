# Mimimi

Type what they said to you, and get it back in mimimi: every vowel turned into an **i**, written and spoken. In
Spanish and English, at <https://mimimi.danilupion.com>.

> ¡No me gusta que me hables así! → ¡Ni mi gisti qii mi hiblis isí!

- **Every creation has its own permanent link** (`/m/<id>`), with a preview for messaging apps.
- **The voice says i's, not a respelling.** The vowels are swapped as sounds, so "time" is said "teem" and "though"
  is said "thee", whatever the spelling.
- No accounts, no analytics. One container, a PostgreSQL database, and a folder of MP3s.

## Contents

- [Quick start](#quick-start)
- [How it speaks](#how-it-speaks)
- [Changing the voices](#changing-the-voices)
- [What is stored](#what-is-stored)
- [Development](#development)
- [Licence and credits](#licence-and-credits)

## Quick start

Requires Node 26 (see `.nvmrc`), pnpm 12 (pinned in `package.json`) and Docker, for a local PostgreSQL.

```sh
cp .env.example .env
pnpm install
pnpm voices:fetch # the enabled voices, about 200 MB, into .data/voices
pnpm db:up
pnpm db:migrate
pnpm start        # http://localhost:3000
```

`.env.example` describes every setting. Deploying is in [docs/delivery.md](docs/delivery.md).

## How it speaks

1. [espeak-ng](https://github.com/espeak-ng/espeak-ng) turns the text into phonemes, with its stress and pauses. It
   knows how numbers, abbreviations and odd spellings are said.
2. Every vowel sound becomes /i/ (`apps/server/src/speech/vowels.ts`). Consonants, stress and rhythm stay, which is
   what makes it recognisable. A diphthong is one i, not two.
3. A [Piper](https://github.com/OHF-Voice/piper1-gpl) voice says those phonemes, on the CPU, in well under a second.
4. The result is kept as an MP3.

This all runs in a worker thread, one text at a time, so the site answers while it speaks. A text that would take too
long to say is refused (`apps/server/src/speech/limits.ts`): 280 digits, read out as words, would take gigabytes.

What's **written** is simpler: each vowel letter is an i, so the original can still be made out ("gusta" → "gisti").

## Changing the voices

The voices are in `apps/server/voices.json`:

| Voice | Language | Enabled | Notes                                                   |
| ----- | -------- | ------- | ------------------------------------------------------- |
| Paco  | Spanish  | yes     | The default                                             |
| Lola  | Spanish  | yes     |                                                         |
| Dave  | Spanish  | no      | As clear as Paco                                        |
| Karen | English  | yes     | The default                                             |
| Kevin | English  | yes     |                                                         |
| Linda | English  | no      | Its i's are less clear, but it can be used commercially |

- **Turn one on or off**: its `enabled`. **Rename it**: its `name`. **Make it the default**: put it first among its
  language's voices.
- **Add one**: pick it from [Piper's samples](https://rhasspy.github.io/piper-samples/), and copy an entry. Its model
  goes under `models`, with its path in [the voices' repository](https://huggingface.co/rhasspy/piper-voices), its
  licence, and the SHA-256 of its `.onnx` and `.onnx.json`. `speaker` is for models with several.
- `longI` makes the i's long (`never`, `stressed` or `always`). English voices may say a clearer i that way: try it.
- Never give a voice another one's `id`: creations refer to it.

Then `pnpm voices:fetch`, and `pnpm start` to hear it. Creations already made keep the voice they were made with.
Each enabled model adds about 65 MB to the image (Linda's, 115 MB) and 150 MB of memory once it's used.

To change how every voice sounds from now on (the rules in `src/speech`), also raise `RECIPE` in
`apps/server/src/creations.ts`, or texts said before will reuse their old recording.

## What is stored

- **PostgreSQL**, `app.creations`: the text, its language and voice, when it was made, and which recording it uses.
  Nothing about who made it. Anyone with a link can open it; ids are random, and pages ask not to be indexed.
- **`AUDIO_DIR`**: the MP3s, named after what they say and how, so the same words in the same voice share one. A lost
  file is made again when somebody opens its link. Past `AUDIO_MAX_MB` there are no new ones; the rest stay.
- Visitors' addresses are only held in memory, to limit how much each can create. Logs have the method, the route and
  the status.
- The GIFs come from gifcept.com (`apps/web/src/gifs.ts`), which therefore sees every visitor's address. The home page
  shows any of them; a creation, always the same one.

Nothing deletes a creation yet. To remove one, as the database's owner (the server's role can't delete):

```sql
DELETE FROM app.creations WHERE id = '<id>' RETURNING audio_key;
-- The recording can go too, if this finds nothing: <AUDIO_DIR>/<its first two characters>/<audio_key>.mp3
SELECT id FROM app.creations WHERE audio_key = '<audio_key>';
```

## Development

- `packages/domain`: what the server and the page share (the written mimimi, the limits).
- `apps/server`: Fastify and Kysely; the API, the speech, the pages.
- `apps/web`: Vite and Preact.
- `db`: the migrations (dbmate) · `e2e`: Playwright · `helm-charts/mimimi`: the umbrella chart.

| Command                            | What it does                                                       |
| ---------------------------------- | ------------------------------------------------------------------ |
| `pnpm check`                       | Lint, types and unit tests                                         |
| `pnpm test:db`                     | The API on a real database (needs `pnpm db:up`)                    |
| `pnpm test:speech`                 | The real voices (needs `pnpm voices:fetch`)                        |
| `pnpm test:e2e`                    | The production build in Chromium (needs both)                      |
| `pnpm db:new <name>`               | A new migration; then `pnpm db:migrate && pnpm db:types`           |
| `pnpm --filter @mimimi/e2e images` | Draws the link preview and the icon again, from `apps/web/og.html` |
| `pnpm release:note`                | The changeset every pull request needs                             |

## Licence and credits

GPL-3.0-or-later, since it includes espeak-ng (GPL-3.0-or-later).

The voices, from [rhasspy/piper-voices](https://huggingface.co/rhasspy/piper-voices), have their own licences:

- **Paco and Lola**: the [Sharvard corpus](https://datashare.ed.ac.uk/handle/10283/574), by Aubanel, García Lecumberri
  and Cooke, CC BY 3.0.
- **Karen and Kevin**: the [Hi-Fi-CAPTAIN corpus](https://ast-astrec.nict.go.jp/en/release/hi-fi-captain/), by NICT,
  CC BY-NC-SA 4.0. **Not for commercial use**: a commercial site must use other English voices.
- **Dave**: davefx, CC0. **Linda**: [LJ Speech](https://keithito.com/LJ-Speech-Dataset/), public domain.

The typeface is [Bricolage Grotesque](https://github.com/ateliertriay/bricolage), SIL OFL 1.1.
