import type { MetadataRoute } from 'next';

/** The background of the app, which the installed app's window and splash screen take. */
const BACKGROUND = '#0d0d10';

/** What a phone or a desktop needs to install the app: its name, icons and how it opens. */
const manifest = (): MetadataRoute.Manifest => ({
	id: '/',
	name: 'Focus Sash',
	short_name: 'Focus Sash',
	description: 'Pokémon VGC tournament preparation multitool',
	start_url: '/',
	scope: '/',
	display: 'standalone',
	background_color: BACKGROUND,
	theme_color: BACKGROUND,
	icons: [
		{ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
		{ src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
		{
			src: '/icons/icon-maskable-512.png',
			sizes: '512x512',
			type: 'image/png',
			purpose: 'maskable',
		},
	],
});

export default manifest;
