# Demo script

A walkthrough of the whole app in about four and a half minutes. Each scene says what to do and what it shows; the
times leave a little room to talk.

## Before recording

Stop `pnpm dev` if it is running, since it uses the same ports. `docker compose up` shares its database volume with
`pnpm infra:up`, so what you noted in development is there. Start the stack and check that it is healthy:

```bash
docker compose up --build -d
docker compose ps
```

Prepare, so nothing has to be typed or waited for on camera:

- **An admin account with history** (`docker compose exec api node dist/scripts/promoteAdmin.js you@example.com`): a
  team with a few dozen games, so the lists have pages and the statistics mean something; your Showdown name under
  **account → player names**; a couple of archetypes with colours; one planned opponent; a match edited once or twice.
- **A second, ordinary account**, signed in in a private window.
- **Two or three replay links** of that team that are not imported yet, and a **Showdown export** of another team, both
  in a text file to paste from.
- **Tabs in this order**: the app (`http://localhost:3000`), the API docs (`http://localhost:4000/api/docs`), RabbitMQ
  (`http://localhost:15672`, Queues tab), the README on the repository's page, opened at the ERD.
- **A terminal** at the repository root showing a finished `pnpm test` (it takes a few minutes, so do not run it live).

## Scenes

### 1. What it is (0:00–0:20)

Signed in as the admin, on **home**. Say what the app brings together: Showdown replays, notes on Pokémon Champions
games, Limitless tournaments and matchup statistics. Point at the status pill (`api: online · db up`).

### 2. Import a team (0:20–0:40)

Open `/teams`. In **import a team**, choose **paste text**, paste the Showdown export, pick the **Format**
and press **Import team**. The team opens with its sprites.

### 3. Replays through the queue (0:40–1:20)

**import** → **import replays**, paste the links under **Replay links**, press **Start import**. Switch to the RabbitMQ
tab: `worker.import.showdown` has a consumer and the message went through it. Back in the app the progress has moved on
by itself, sent by the API as server-sent events. Each game went to the team that played it.

### 4. The team's numbers (1:20–2:00)

**team** opens the active team, the one with history: go to **games**. Filter by **Result** and **Archetype**, go to the next page, and
mark a game **reviewed**. Open **usage** (how each Pokémon was brought, led and mega evolved, the best lead pairs), then
**matchups** (win rates against every Pokémon met).

### 5. The notebook keeps everything (2:00–2:35)

**matches** → open a match. Change a note and press **Save changes**, which goes back to the list, then open the match
again. Under the form, **History** has every version, imported ones included. On an older one press **Restore this
version**, then **Bring it back?**. The restore is itself a new version, so nothing is lost.

### 6. Archetypes and the planner (2:35–3:00)

Open **planner**: the opposing teams to prepare for, each with its lead and back plans and the games played against it.
Below them, the **archetype matrix** shows every team of the format against every archetype it met, with their colours.

### 7. Limitless (3:00–3:15)

**tours**: **on limitless** lists the latest tournaments of the regulation. In **your tournaments**, point at the
**Follow** switch and **Sync now**: a followed tournament is synced every three minutes.

### 8. Roles and accounts (3:15–3:55)

In the private window open `/admin`: **Admins only**. In the admin's window open `/admin`: search for the second
account, then press **Deactivate** and **Deactivate?**. In the private window reload the page: it lands on the sign-in
page, and signing in again says the account has been deactivated. Back as admin, press **Reactivate**.

### 9. Under the hood (3:55–4:30)

- **API docs**: show the groups, then `GET /api/v1/admin/users` with `page`, `pageSize`, `q` and `role`.
- **The error format**: open `http://localhost:3000/api/v1/admin/users?pageSize=500` in a new tab, which answers
  `{ error: { code, message, details, requestId } }`.
- **README**: scroll through the ERD.
- **Terminal**: `docker compose ps` (postgres, rabbitmq, api, worker, web), the migrations in `packages/db/drizzle`, the
  summary of the last `pnpm test`, and `git log --oneline` for the Conventional Commits.

## What the scenes cover

| Topic                             | Scene   |
| --------------------------------- | ------- |
| Sign-in and two roles             | 1, 8    |
| Pagination and filters            | 4, 8, 9 |
| OpenAPI documentation             | 9       |
| Validation and the error format   | 9       |
| Unit and integration tests        | 9       |
| Database migrations               | 9       |
| Asynchronous messaging (RabbitMQ) | 3, 7    |
| Docker Compose                    | 9       |
| README and ERD                    | 9       |

## If something goes wrong

Showdown and Limitless are outside services. If one of them does not answer, skip the live import in scene 3 and show
**all imports** on the same page, then carry on: everything after it works from data already stored.
