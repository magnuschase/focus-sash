// Renders the video to out/focus-sash-launch.mp4: first what it needs of its own, then the video itself.
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const run = (command, ...args) => execFileSync(command, args, { cwd: root, stdio: 'inherit' });

if (!existsSync(`${root}/public/demo/api.json`)) {
	throw new Error('public/demo/api.json is missing: see README.md for how to capture it.');
}
mkdirSync(`${root}/public/generated`, { recursive: true });
copyFileSync(
	`${root}/../web/public/focus-sash-sprite-sv.png`,
	`${root}/public/generated/focus-sash.png`
);
run('node', 'scripts/soundtrack.mjs');
run('remotion', 'still', 'Phone', 'public/generated/phone.png', '--scale=2.5');
// Anything after `pnpm render` goes to Remotion, e.g. --frames=0-479 or --muted.
run('remotion', 'render', 'Launch', 'out/focus-sash-launch.mp4', ...process.argv.slice(2));
