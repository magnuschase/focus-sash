import path from 'node:path';
import { Config } from '@remotion/cli/config';
import { enableTailwind } from '@remotion/tailwind-v4';

const shim = (name: string) => path.join(process.cwd(), 'src/shims', name);

Config.setEntryPoint('src/index.ts');
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);
Config.setCrf(16);
Config.setChromiumOpenGlRenderer('angle');
// Pages load their sprites when they first show.
Config.setDelayRenderTimeoutInMilliseconds(60_000);

// The web app's pages are bundled as they are; only what Next.js gives them is replaced.
Config.overrideWebpackConfig((current) => {
	const config = enableTailwind(current);
	return {
		...config,
		module: {
			...config.module,
			rules: [...(config.module?.rules ?? []), { test: /\.pdf$/, type: 'asset/resource' }],
		},
		resolve: {
			...config.resolve,
			alias: {
				...config.resolve?.alias,
				'@': path.join(process.cwd(), '../web/src'),
				'next/link': shim('link.tsx'),
				'next/image': shim('image.tsx'),
				'next/navigation': shim('navigation.ts'),
			},
		},
	};
});
