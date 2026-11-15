import path from 'node:path';
import type { NextConfig } from 'next';
import { PHASE_DEVELOPMENT_SERVER } from 'next/constants';

// Server-side address of the NestJS API. The browser only ever talks to this app: /api/* is rewritten,
// which keeps Better Auth cookies same-origin. Rewrites are resolved at build time.
const apiInternalUrl = process.env.API_INTERNAL_URL ?? 'http://localhost:4000';

// Tells builds apart: data kept for offline use by one build is not read by another, whose shape
// may differ.
const buildId = new Date().toISOString();

const nextConfig = (phase: string): NextConfig => ({
	output: 'standalone',
	// next commands run from apps/web; tracing must include the workspace packages.
	outputFileTracingRoot: path.resolve(process.cwd(), '../..'),
	transpilePackages: ['@focus-sash/ui', '@focus-sash/hooks'],
	// next dev would write an AGENTS.md for AI coding tools into the app, again on every start.
	agentRules: false,
	env: { NEXT_PUBLIC_BUILD_ID: buildId },
	images: {
		remotePatterns: [{ protocol: 'https', hostname: 'play.pokemonshowdown.com' }],
	},
	// The service worker is checked for a new version on every visit, never served from a cache.
	headers: () =>
		Promise.resolve([
			{
				source: '/sw.js',
				headers: [{ key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' }],
			},
		]),
	rewrites: () =>
		Promise.resolve({
			// The development server answers with a worker that removes one a production build left on
			// the same address, which would serve that build's pages and code instead.
			beforeFiles:
				phase === PHASE_DEVELOPMENT_SERVER ? [{ source: '/sw.js', destination: '/sw-dev.js' }] : [],
			afterFiles: [
				{
					source: '/api/:path*',
					destination: `${apiInternalUrl}/api/:path*`,
				},
			],
			fallback: [],
		}),
});

export default nextConfig;
