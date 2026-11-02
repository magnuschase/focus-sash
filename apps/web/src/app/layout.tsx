import { GeistMono } from 'geist/font/mono';
import { GeistSans } from 'geist/font/sans';
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Providers } from '@/components/providers/Providers';
import './globals.css';
import Head from 'next/head';

export const metadata: Metadata = {
	title: {
		default: 'Focus Sash',
		template: '%s | Focus Sash',
	},
	description: 'Pokémon VGC tournament preparation multitool',
};

const RootLayout = ({ children }: { children: ReactNode }) => (
	<html lang='en' className={`${GeistSans.variable} ${GeistMono.variable}`}>
		<Head>
			<link rel='icon' href='/favicon.ico' sizes='any' />
		</Head>
		<body>
			<Providers>{children}</Providers>
		</body>
	</html>
);

export default RootLayout;
