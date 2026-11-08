#!/usr/bin/env bash
# Runs on the server and switches ~/focus-sash to the given image tag. See docs/deploy.md.
set -euo pipefail

tag="$1"
cd ~/focus-sash

# The API migrates the database when it starts, so keep a dump from just before that.
# shellcheck disable=SC2016 # expanded inside the container
docker compose exec -T postgres sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' |
	gzip > ~/backups/focus-sash-pre-deploy.sql.gz

sed -i "s/^IMAGE_TAG=.*/IMAGE_TAG=$tag/" .env
docker compose pull --quiet api worker web
docker compose up -d --no-build --wait --wait-timeout 180

# The web app reaches the API through its rewrite, so this covers both.
healthy=false
for _ in $(seq 1 30); do
	if docker compose exec -T web wget -qO- http://127.0.0.1:3000/api/v1/health | grep -q '"status":"ok"'; then
		healthy=true
		break
	fi
	sleep 2
done
if [ "$healthy" != true ]; then
	echo "$tag did not become healthy" >&2
	exit 1
fi

# Older versions stay on GHCR; keeping them here would fill the disk.
image_repository="$(sed -n 's/^IMAGE_REPOSITORY=//p' .env)"
docker images --format '{{.Repository}}:{{.Tag}}' "$image_repository-*" |
	grep -v ":$tag\$" |
	xargs -r docker rmi > /dev/null || true

echo "Deployed $tag"
