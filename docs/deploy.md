# Deployment

One server running Docker Compose. It pulls the images that [CD](../.github/workflows/cd.yml) publishes to GHCR, with
Cloudflare in front of it. `docker-compose.prod.yml` keeps Postgres, RabbitMQ and the API off the host's network and
caps every container's logs at 30 MB.

## What you need

- An x86-64 server with Docker and Compose 2.24 or newer. CD only builds `linux/amd64` images.
- At least 2 GB of RAM and 10 GB of disk. The whole stack used about 0.7 GB after light use, and its images take about
  2.5 GB. Do not build the images on a small server; CD does that.
- A domain on Cloudflare (the free plan is enough).

## First deployment

**1. Install Docker on the server** and check that it can run containers:

```bash
docker compose version
```

```bash
docker run --rm hello-world
```

**2. Point the domain at the server,** in one of two ways:

- **Cloudflare Tunnel** (recommended). Encrypted all the way, and no web port is open on the server. In the Cloudflare
  dashboard, under Networking, Tunnels, create a tunnel and copy the token from its install command, without running it.
  Once the server runs (step 6), add a route to it: a published application at `focus.example.com` with the service URL
  `http://web:3000`.
- **Cloudflare proxy.** Add a proxied `AAAA` record with the server's IPv6 address, set SSL/TLS to Flexible and turn on
  Always Use HTTPS. Cloudflare's connection to the server is not encrypted in this mode, and whoever finds the address
  can go around Cloudflare and the sign-in limits, unless a firewall lets only Cloudflare in.

Sign-in limits count by the address Cloudflare reports (`cf-connecting-ip`). Without Cloudflare in front, set
`CLIENT_IP_HEADER` in `.env` to a header that your proxy always sets itself, such as `x-forwarded-for`.

**3. Copy the files to the server** (from a checkout of this repository):

```bash
ssh -p <ssh-port> root@<server> 'mkdir -p ~/focus-sash ~/backups'
```

```bash
scp -P <ssh-port> docker-compose.yml docker-compose.prod.yml root@<server>:~/focus-sash/
```

```bash
scp -P <ssh-port> .env.example root@<server>:~/focus-sash/.env
```

Everything below runs on the server, in `~/focus-sash`.

**4. Fill in `.env`** before the first start, because Postgres keeps the password it first started with:

```bash
chmod 600 .env
```

| Variable                                               | Value                                                                            |
| ------------------------------------------------------ | -------------------------------------------------------------------------------- |
| `COMPOSE_FILE`                                         | `docker-compose.yml:docker-compose.prod.yml` (uncomment it)                      |
| `IMAGE_REPOSITORY`                                     | `ghcr.io/<owner>/<repo>`, in lowercase                                           |
| `IMAGE_TAG`                                            | `latest`, or a tag from the rollback section                                     |
| `WEB_PUBLISH`                                          | `80` behind the Cloudflare proxy; leave it out for a tunnel                      |
| `COMPOSE_PROFILES`, `TUNNEL_TOKEN`                     | for a tunnel only: `tunnel`, and the token from step 2                           |
| `POSTGRES_PASSWORD`, `RABBITMQ_PASSWORD`               | `openssl rand -hex 24` (hex, because they go into connection URLs)               |
| `BETTER_AUTH_SECRET`                                   | `openssl rand -base64 32`                                                        |
| `BETTER_AUTH_URL`, `WEB_ORIGIN`                        | `https://focus.example.com`                                                      |
| `SMTP_HOST`, `SMTP_USER`, `SMTP_PASSWORD`, `MAIL_FROM` | the mail server, see [E-mail](#e-mail)                                           |
| `DISCORD_CLIENT_ID`, `DISCORD_CLIENT_SECRET`           | optional; add the redirect `https://focus.example.com/api/auth/callback/discord` |

The API and worker get their `DATABASE_URL` and `RABBITMQ_URL` from Compose, so those two lines can stay as they are.

**5. Log in to GHCR** if the images are private, with a personal access token that has only `read:packages`:

```bash
docker login ghcr.io -u <github-user>
```

**6. Start it.** The API applies the migrations and loads the dex on its first start:

```bash
docker compose pull
```

```bash
docker compose up -d --no-build
```

```bash
docker compose ps
```

**7. Create the first admin:** sign up on the site, open the link in the confirmation e-mail, then run:

```bash
docker compose exec api node dist/scripts/promoteAdmin.js you@example.com
```

Then check that you can sign in, that signing out and opening `/teams` lands on `/login` on your domain, and that an
import's progress updates live. Anyone who finds the site can sign up.

## E-mail

New accounts and password resets need e-mail, so `docker compose` refuses every command without the four settings, the
backup below included. Any SMTP server with a login works, on port 587 with STARTTLS or, with `SMTP_PORT=465`, TLS from
the start.

| Variable        | Value                                                                   |
| --------------- | ----------------------------------------------------------------------- |
| `SMTP_HOST`     | the server's name, as in its TLS certificate                            |
| `SMTP_USER`     | the login, usually the whole address                                    |
| `SMTP_PASSWORD` | in single quotes if it has a `$` or a `#`                               |
| `MAIL_FROM`     | `Focus Sash <no-reply@focus.example.com>`, an address the login may use |

Check that the server can reach it (this prints `open`):

```bash
timeout 5 bash -c '</dev/tcp/<smtp-host>/587' && echo open
```

The sender's domain needs SPF and DKIM records for that mail server, or the e-mails end up in spam. A domain can have
only one SPF record, so add the mail server to the one it has. The
[privacy policy](<../apps/web/src/app/(public)/privacy/page.tsx>) names who sends the e-mails.

## Updating

Every push to `main` publishes new images, and [automatic deployment](#automatic-deployment) puts them on the server.
Without it, run these on the server:

```bash
docker compose pull
```

```bash
docker compose up -d --no-build
```

To go back, run the Deploy workflow by hand (Actions, Deploy, Run workflow) with an older `main-<short-sha>` tag. Without
automatic deployment, set `IMAGE_TAG` to that tag and run the two commands above. The API migrates the database on
start, so going back past a migration means restoring a backup taken before it.

## Automatic deployment

[deploy.yml](../.github/workflows/deploy.yml) runs after CD has pushed the images and CI has passed on the same commit.
It copies the Compose files and the deploy script to the server, saves a dump to `~/backups/focus-sash-pre-deploy.sql.gz`, switches
`IMAGE_TAG` to that commit's images, waits until they are healthy and removes the older ones. It is skipped until
`DEPLOY_ENABLED` is `true`, and it needs a server that has already been deployed by hand.

**1. Create a key used only for this,** outside the repository:

```bash
ssh-keygen -t ed25519 -N '' -C focus-sash-deploy -f /tmp/focus-sash-deploy
```

**2. Allow it on the server** by adding a line to `~/.ssh/authorized_keys`: the word `restrict`, a space, and the
contents of `/tmp/focus-sash-deploy.pub`.

**3. Add these in the repository's settings,** under Secrets and variables, Actions:

| Kind     | Name                 | Value                                                                 |
| -------- | -------------------- | --------------------------------------------------------------------- |
| Secret   | `DEPLOY_SSH_KEY`     | the contents of `/tmp/focus-sash-deploy`                              |
| Secret   | `DEPLOY_HOST`        | the server's address                                                  |
| Secret   | `DEPLOY_PORT`        | its SSH port                                                          |
| Secret   | `DEPLOY_KNOWN_HOSTS` | `[<address>]:<port> ` followed by `/etc/ssh/ssh_host_ed25519_key.pub` |
| Variable | `DEPLOY_ENABLED`     | `true`                                                                |

The address is a secret too, although it is not one: workflow logs show variables, and anyone can read the logs of a
public repository.

**4. Delete both key files.** The key can log in to the server as root, so GitHub should hold the only copy.

The server pulls images with the token from `docker login`, so deployments stop working when that token expires.

## Backups

Add this line with `crontab -e`. It keeps one dump for each day of the week:

```cron
0 4 * * * cd ~/focus-sash && docker compose exec -T postgres sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' | gzip > ~/backups/focus-sash-$(date +\%a).sql.gz
```

A second line removes the dump from before a deployment once it is a week old. Deleted accounts must not linger in
backups, and the [privacy policy](<../apps/web/src/app/(public)/privacy/page.tsx>) promises 8 days at most:

```cron
30 4 * * * find ~/backups -name '*.sql.gz' -mtime +6 -delete
```

A dump on the same machine does not survive losing that machine, so copy `~/backups` somewhere else too, with the same
limit on how long copies are kept.

To restore one:

```bash
docker compose stop api worker web
```

```bash
docker compose exec -T postgres sh -c 'dropdb -U "$POSTGRES_USER" "$POSTGRES_DB" && createdb -U "$POSTGRES_USER" "$POSTGRES_DB"'
```

```bash
gunzip -c ~/backups/focus-sash-Mon.sql.gz | docker compose exec -T postgres sh -c 'psql -q -U "$POSTGRES_USER" "$POSTGRES_DB"'
```

```bash
docker compose up -d --no-build
```

## Notes for Mikrus

- Outsider, which comes with the paid plans, can send the e-mails. Activate it in the Mikrus panel, then in its own panel
  (`https://outsider.mikr.us:2222`) add your domain, create the mailbox, turn on DKIM and copy the DKIM record to your
  DNS. Use `SMTP_HOST=outsider.mikr.us` with the mailbox's address and password.
- To keep receiving mail elsewhere (e.g. Cloudflare Email Routing), leave the domain's MX records alone and only add
  `include:outsider.mikr.us` to its SPF record. Also turn off local mail delivery for the domain in Outsider's panel, or
  e-mails the app sends to addresses of that domain stay on Outsider.
- Pick Ubuntu 22.04 or newer. The `chce_dockera.sh` script from Mikrus's NOOBS scripts installs Docker and Compose.
- The SSH port is 10000 plus the machine's ID.
- Port 80 is reachable only over IPv6, which is how the Cloudflare proxy connects to the server.
- Without a domain, set `WEB_PUBLISH` to one of the plan's service ports (20000 or 30000 plus the ID) and use
  `https://<name>-<port>.mikrus.cloud` for `BETTER_AUTH_URL` and `WEB_ORIGIN`. Mikrus handles the HTTPS.
- The backup space (Strych, 200 MB over rsync) is enough for the dumps while the database is small.
