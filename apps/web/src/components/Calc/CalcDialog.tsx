'use client';

import { useTeam } from '@focus-sash/hooks';
import {
	Button,
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
	Spinner,
} from '@focus-sash/ui';
import { Calculator } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useState } from 'react';
import type { ICalculatorMatch } from './CalculatorMatch.interface';

type CalculatorStart = Omit<ICalculatorMatch, 'team'>;

// The calculator carries its whole dex: only those who open it load it.
const DamageCalculator = dynamic(
	() => import('./DamageCalculator').then((module) => module.DamageCalculator),
	{ ssr: false, loading: () => <Spinner className='mx-auto size-6' /> }
);

const OpenCalculator = ({
	teamId,
	getStart,
	saveLabel,
	onSaveResult,
}: {
	teamId: string;
	getStart: () => CalculatorStart;
	saveLabel: string;
	onSaveResult: (summary: string) => unknown;
}) => {
	const { data: team } = useTeam(teamId);
	// Read once: the calculator shows things as they were when it opened.
	const [start] = useState(getStart);

	return (
		<DamageCalculator
			match={{ ...start, team }}
			saveLabel={saveLabel}
			onSaveResult={onSaveResult}
		/>
	);
};

/** A button that opens the calculator on a team and its opponents, to keep the results worth it. */
export const CalcDialog = ({
	teamId,
	buttonLabel,
	buttonClassName,
	title,
	description,
	saveLabel,
	getStart,
	onSaveResult,
}: {
	teamId: string;
	/** What a screen reader says of the button, which only reads "Calc". */
	buttonLabel: string;
	buttonClassName?: string;
	title: string;
	description: string;
	saveLabel: string;
	getStart: () => CalculatorStart;
	onSaveResult: (summary: string) => unknown;
}) => (
	<Dialog>
		<DialogTrigger asChild>
			<Button
				type='button'
				size='sm'
				variant='outline'
				aria-label={buttonLabel}
				className={buttonClassName}
			>
				<Calculator aria-hidden />
				Calc
			</Button>
		</DialogTrigger>
		<DialogContent className='max-w-7xl gap-3 p-4 sm:p-5'>
			<DialogHeader>
				<DialogTitle>{title}</DialogTitle>
				<DialogDescription>{description}</DialogDescription>
			</DialogHeader>
			<OpenCalculator
				teamId={teamId}
				getStart={getStart}
				saveLabel={saveLabel}
				onSaveResult={onSaveResult}
			/>
		</DialogContent>
	</Dialog>
);
