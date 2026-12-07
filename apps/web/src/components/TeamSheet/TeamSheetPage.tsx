'use client';

import type { ParsedPaste } from '@focus-sash/contracts';
import { useTeams } from '@focus-sash/hooks';
import {
	Card,
	CardDescription,
	CardHeader,
	CardTitle,
	SelectFormField,
	Spinner,
} from '@focus-sash/ui';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { PasteImportButton } from '../Notebook/PasteImportButton';
import { TeamSheetForm } from './TeamSheetForm';
import { TeamSheetMembers } from './TeamSheetMembers';

const TEAMS = { page: 1, pageSize: 50, includeArchived: true } as const;
const PASTED = 'pasted';

/**
 * Fills in the official team list for a tournament, from one of the user's teams (the `?teamId=`
 * of a link, or the active one) or a pasted one.
 */
export const TeamSheetPage = () => {
	const searchParams = useSearchParams();
	const [picked, setPicked] = useState(searchParams.get('teamId'));
	const [paste, setPaste] = useState<ParsedPaste | null>(null);
	const { data: teams, isPending } = useTeams(TEAMS);
	const items = teams?.items ?? [];
	// The API lists the active team first.
	const team = items.find(({ id }) => id === picked) ?? items[0];
	const isPasted = picked === PASTED && paste !== null;
	const members = (isPasted ? paste.members : team?.members) ?? [];

	return (
		<div className='grid items-start gap-6 lg:grid-cols-2'>
			<Card>
				<CardHeader className='flex-col items-start gap-1'>
					<CardTitle>team sheet</CardTitle>
					<CardDescription>
						The official Play! Pokémon team list, filled in and ready to print. Always check it
						against your team in the game.
					</CardDescription>
				</CardHeader>
				<div className='mb-5 flex flex-wrap items-end gap-3'>
					<div className='min-w-48 flex-1'>
						<SelectFormField
							name='team'
							label='Team'
							placeholder='No teams yet'
							disabled={items.length === 0 && !paste}
							options={[
								...items.map(({ id, name }) => ({ value: id, label: name })),
								...(paste ? [{ value: PASTED, label: paste.title ?? 'Pasted team' }] : []),
							]}
							value={isPasted ? PASTED : (team?.id ?? '')}
							onChange={setPicked}
							error={null}
						/>
					</div>
					<PasteImportButton
						id='teamSheetPaste'
						label='Paste a team'
						textLabel='A pokepast.es link or the export text'
						submitLabel='Use this team'
						onImport={(next) => {
							setPaste(next);
							setPicked(PASTED);
						}}
					/>
				</div>
				{isPending && !isPasted && <Spinner className='mx-auto size-6' />}
				{members.length > 0 && <TeamSheetMembers members={members} />}
				{!isPending && members.length === 0 && (
					<p className='text-sm text-muted'>Import a team or paste one to fill in its sheet.</p>
				)}
			</Card>
			<Card>
				<CardHeader className='flex-col items-start gap-1'>
					<CardTitle>player</CardTitle>
					<CardDescription>
						Leave a field empty to write it in by hand. Your details are only kept in this browser,
						until you sign out.
					</CardDescription>
				</CardHeader>
				<TeamSheetForm members={members} />
			</Card>
		</div>
	);
};
