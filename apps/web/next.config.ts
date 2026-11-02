import path from 'node:path';
import type { NextConfig } from 'next';

// Server-side address of the NestJS API. The browser only ever talks to this app: /api/* is rewritten,
// which keeps Better Auth cookies same-origin. Rewrites are resolved at build time.
const apiInternalUrl = process.env.API_INTERNAL_URL ?? 'http://localhost:4000';

const nextConfig: NextConfig = {
	output: 'standalone',
	// next commands run from apps/web; tracing must include the workspace packages.
	outputFileTracingRoot: path.resolve(process.cwd(), '../..'),
	transpilePackages: ['@focus-sash/ui', '@focus-sash/hooks'],
	images: {
		remotePatterns: [{ protocol: 'https', hostname: 'play.pokemonshowdown.com' }],
	},
	rewrites: () =>
		Promise.resolve([
			{
				source: '/api/:path*',
				destination: `${apiInternalUrl}/api/:path*`,
			},
		]),
};

export default nextConfig;
