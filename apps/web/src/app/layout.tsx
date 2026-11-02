import { IBM_Plex_Mono, IBM_Plex_Sans, Space_Grotesk } from 'next/font/google';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Providers } from '@/components/providers/Providers';
import './globals.css';
import Head from 'next/head';
import { cn } from '@focus-sash/ui';

const ibmPlexSans = IBM_Plex_Sans({
	subsets: ['latin'],
	weight: ['400', '500'],
	variable: '--font-sans',
});

const ibmPlexMono = IBM_Plex_Mono({
	subsets: ['latin'],
	weight: ['400', '500'],
	variable: '--font-mono',
});

// Display face for headings. Kept separate from the IBM Plex Sans body so headings
// carry real weight contrast instead of collapsing into the body face.
const spaceGrotesk = Space_Grotesk({
	subsets: ['latin'],
	weight: ['600', '700'],
	variable: '--font-display',
});

export const metadata: Metadata = {
	title: {
		default: 'Focus Sash',
		template: '%s | Focus Sash',
	},
	description: 'Pokémon VGC tournament preparation multitool',
};

const RootLayout = ({ children }: { children: ReactNode }) => (
	<html
		lang='en'
		className={cn('font-sans', ibmPlexSans.variable, spaceGrotesk.variable, ibmPlexMono.variable)}
	>
		<Head>
			<link rel='icon' href='/favicon.ico' sizes='any' />
		</Head>
		<body>
			<Providers>{children}</Providers>
		</body>
	</html>
);

export default RootLayout;
