'use client';

import type { Team } from '@focus-sash/contracts';
import {
	Button,
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle,
	DialogTrigger,
	Spinner,
	toast,
} from '@focus-sash/ui';
import { Calculator } from 'lucide-react';
import dynamic from 'next/dynamic';
import { useState } from 'react';
import { useFormContext } from 'react-hook-form';
import { toCalcMember } from '@/lib/calc/toCalcMember';
import type { MatchNotebookFormValues } from '@/lib/schemas/matches/matchNotebookForm.schema';
import type { ICalculatorMatch } from '../Calc/CalculatorMatch.interface';

// The calculator carries its whole dex: only those who open it load it.
const DamageCalculator = dynamic(
	() => import('../Calc/DamageCalculator').then((module) => module.DamageCalculator),
	{ ssr: false, loading: () => <Spinner className='mx-auto size-6' /> }
);

/** The calculator for a game: its team against the six noted, from the leads when they are. */
const GameCalculator = ({
	index,
	team,
	onSaveResult,
}: {
	index: number;
	team: Team | undefined;
	onSaveResult: (summary: string) => void;
}) => {
	const { getValues } = useFormContext<MatchNotebookFormValues>();
	// Read once: the calculator shows the form as it was when opened.
	const [start] = useState<Omit<ICalculatorMatch, 'team'>>(() => {
		const slots = getValues('opponentTeam').flatMap((slot) =>
			slot.mon ? [{ ...slot, mon: slot.mon }] : []
		);
		const game = getValues(`games.${index}`);
		return {
			opponentMembers: slots.map(toCalcMember),
			firstLeft: Math.max(
				0,
				team?.members.findIndex((member) => member.species.id === game.self.slots[0]) ?? 0
			),
			firstRight: Math.max(
				0,
				slots.findIndex((slot) => slot.mon.speciesId === game.opponent.slots[0])
			),
		};
	});

	return <DamageCalculator match={{ ...start, team }} onSaveResult={onSaveResult} />;
};

/** A button on a game that runs calcs over the note, and adds the ones worth keeping to it. */
export const GameCalcDialog = ({ index, team }: { index: number; team: Team | undefined }) => {
	const { getValues, setValue } = useFormContext<MatchNotebookFormValues>();
	const gameNumber = index + 1;

	const saveToNotes = (summary: string) => {
		const name = `games.${index}.notes` as const;
		const notes = getValues(name).trimEnd();
		setValue(name, notes ? `${notes}\n${summary}` : summary, { shouldDirty: true });
		toast.success(`Added to the notes of game ${gameNumber}`);
	};

	return (
		<Dialog>
			<DialogTrigger asChild>
				<Button
					type='button'
					size='sm'
					variant='outline'
					aria-label={`Damage calc for game ${gameNumber}`}
					className='self-start lg:mt-auto'
				>
					<Calculator aria-hidden />
					Calc
				</Button>
			</DialogTrigger>
			<DialogContent className='max-w-7xl gap-3 p-4 sm:p-5'>
				<DialogHeader>
					<DialogTitle>{`calc for game ${gameNumber}`}</DialogTitle>
					<DialogDescription>
						Your team against the six noted. Save a result to add it to the notes of this game.
					</DialogDescription>
				</DialogHeader>
				<GameCalculator index={index} team={team} onSaveResult={saveToNotes} />
			</DialogContent>
		</Dialog>
	);
};
