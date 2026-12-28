# Launch video

A 92-second video of the app, 1920×1080 at 60 fps, made with [Remotion](https://www.remotion.dev). It shows the web
app's real pages: `apps/web/src` is bundled as it is, and what the pages ask the API for is answered from a file of
captured answers. A script moves the camera and the pointer, clicks and types, frame by frame.

Remotion is free for individuals, non-profits and companies of up to 3 people; larger ones need a
[company license](https://www.remotion.dev/docs/license) to use it.

## Render it

```bash
pnpm --filter @focus-sash/video render
```

writes `apps/video/out/focus-sash-launch.mp4`. Arguments go on to Remotion: `render --muted` leaves the music out,
`render --frames=0-479` renders the first scene only. `pnpm --filter @focus-sash/video studio` opens the editor (after
one render, which also makes the pictures and the music the scenes use).

It needs `public/demo/api.json`, the captured answers, and a network for the sprites. The answers come from a real
account, so they stay out of git, cleaned or not.

## Capture the demo data

1. Copy the database into a throwaway one, never the one in use, and clean the copy:

   ```bash
   psql -v account=<e-mail> -v team='<team name>' -d <copy> < apps/video/data/clean.sql
   psql -d <copy> < apps/video/data/running-tournament.sql
   ```

   `clean.sql` keeps one team and its statistics. Opponents become "Rival 1", "Rival 2" and so on; replay ids and links,
   notes, videos, paste links, player names, e-mail addresses and sign-ins go; dates move by a fixed number of days. The
   planner notes that can be read in the video are written in that file. `running-tournament.sql` stages the one row that
   is not from the account: a tournament that is still being played, with a made-up number of players.

2. Run an API on the copy (`DATABASE_URL`, `API_PORT=4100`), give the account a password of its own, sign in, and note
   every game of one tournament match: the notebook scene opens that match and types its own notes over them.

3. Save the answers. The script refuses to when it finds an e-mail address, a replay link or a paste link in them:

   ```bash
   API=http://localhost:4100 COOKIE='better-auth.session_token=…' pnpm --filter @focus-sash/video capture
   ```

## How it is put together

| Path                     | What it does                                                                                 |
| ------------------------ | -------------------------------------------------------------------------------------------- |
| `src/scenes/scenes.ts`   | The scenes in order with their lengths, in bars of the music (120 beats a minute)            |
| `src/scenes/*Scene.tsx`  | One scene each: its sentence and the script of what happens on the page                      |
| `src/app/AppWindow.tsx`  | A page of the web app in a window; every frame waits until its data and pictures are there   |
| `src/app/mockApi.ts`     | Answers the app's API calls from the captured answers                                        |
| `src/shims`              | Stand-ins for `next/link`, `next/image` and `next/navigation`                                |
| `src/Phone.tsx`          | The phone's screen, a picture of its own: the app picks its layout by the width of the video |
| `scripts/soundtrack.mjs` | Computes the music, so there is nothing to license; its scene changes follow `scenes.ts`     |

A new feature gets a scene file and a line in `scenes.ts`. If its page asks for something that was not captured, the
render logs `[demo] no captured answer for …`: add that address to `scripts/capture.mjs`.
