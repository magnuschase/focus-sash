'use client';

import { MATCH_SOURCE, type MatchDetail } from '@focus-sash/contracts';
import { useResolveSourceProposal } from '@focus-sash/hooks';
import { Button, toast } from '@focus-sash/ui';

/**
 * Says what the tournament's site reports now of a round the user changed, and lets them take it (a new
 * version) or keep theirs; either way it is not asked again for the same report.
 */
export const SourceProposalBanner = ({
	match,
	onTaken,
}: {
	match: MatchDetail;
	/** The version that took the site's report. */
	onTaken: (version: number) => void;
}) => {
	const resolve = useResolveSourceProposal();
	if (!match.sourceProposal) {
		return null;
	}
	const site = match.source === MATCH_SOURCE.Pokedata ? 'Pokedata' : 'Limitless';

	const answer = async (take: boolean) => {
		try {
			const resolved = await resolve.mutateAsync({ matchId: match.id, take });
			if (take) {
				toast.success(`${site}’s version saved as version ${resolved.version}`);
				onTaken(resolved.version);
			} else {
				toast.success('Kept your version');
			}
		} catch {
			// The mutation's hook shows the error.
		}
	};

	return (
		<section
			aria-label={`What ${site} says now`}
			className='mb-6 flex flex-col gap-3 rounded-lg border border-accent/40 bg-accent-muted px-4 py-3 text-sm'
		>
			<p>{`${site} now says something else about this round than your version does:`}</p>
			<ul className='flex list-disc flex-col gap-1 pl-5'>
				{match.sourceProposal.changes.map((change) => (
					<li key={change}>{change}</li>
				))}
			</ul>
			<span className='flex flex-wrap gap-2'>
				<Button
					size='sm'
					variant='secondary'
					disabled={resolve.isPending}
					onClick={() => answer(true)}
				>
					{`Take ${site}’s version`}
				</Button>
				<Button
					size='sm'
					variant='ghost'
					disabled={resolve.isPending}
					onClick={() => answer(false)}
				>
					Keep mine
				</Button>
			</span>
		</section>
	);
};
