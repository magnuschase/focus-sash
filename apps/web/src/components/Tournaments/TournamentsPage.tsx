'use client';

import { Card, CardDescription, CardHeader, CardTitle } from '@focus-sash/ui';
import { useRef, useState } from 'react';
import { LimitlessTournamentList } from './LimitlessTournamentList';
import { TournamentImportForm } from './TournamentImportForm';
import { TournamentsTable } from './TournamentsTable';

/**
 * Tournaments: import the user's rounds of a Limitless tournament (from its link, or found by
 * searching Limitless), follow running ones, and the tournaments imported so far.
 */
export const TournamentsPage = () => {
	const [link, setLink] = useState('');
	const importCard = useRef<HTMLDivElement>(null);

	return (
		<div className='flex flex-col gap-8'>
			<div ref={importCard} className='scroll-mt-24'>
				<Card>
					<CardHeader className='flex-col items-start gap-1'>
						<CardTitle>import a tournament</CardTitle>
						<CardDescription>
							Your finished rounds of a Limitless tournament become matches, each with your
							opponent&apos;s team sheet. Leads and picks are not on Limitless: add them in each
							match&apos;s notes.
						</CardDescription>
					</CardHeader>
					{/* A tournament picked below starts the form over with its link. */}
					<TournamentImportForm key={link} initialLink={link} />
				</Card>
			</div>
			<TournamentsTable />
			<LimitlessTournamentList
				onImport={(url) => {
					setLink(url);
					importCard.current?.scrollIntoView({ behavior: 'smooth' });
				}}
			/>
		</div>
	);
};
