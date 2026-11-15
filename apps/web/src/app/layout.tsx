import { IBM_Plex_Mono, IBM_Plex_Sans, Space_Grotesk } from 'next/font/google';
import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import { Providers } from '@/components/providers/Providers';
import { ServiceWorker } from '@/components/providers/ServiceWorker';
import './globals.css';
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
	applicationName: 'Focus Sash',
	// Opened from the home screen of an iPhone it is an app of its own, without Safari's bars.
	appleWebApp: { capable: true, title: 'Focus Sash', statusBarStyle: 'black' },
	icons: { icon: '/favicon.ico', apple: '/icons/apple-touch-icon.png' },
};

/** The browser's and the installed app's bars take the page's background. */
export const viewport: Viewport = { themeColor: '#0d0d10' };

const RootLayout = ({ children }: { children: ReactNode }) => (
	<html
		lang='en'
		className={cn('font-sans', ibmPlexSans.variable, spaceGrotesk.variable, ibmPlexMono.variable)}
	>
		<body>
			<Providers>{children}</Providers>
			<ServiceWorker />
		</body>
	</html>
);

export default RootLayout;
