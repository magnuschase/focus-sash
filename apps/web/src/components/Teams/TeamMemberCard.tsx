import type { TeamMember } from '@focus-sash/contracts';
import { MonoLabel, PokemonSprite } from '@focus-sash/ui';
import { formatStatSpread } from '@/lib/formatStatSpread';

export const TeamMemberCard = ({ member }: { member: TeamMember }) => {
	const evs = formatStatSpread(member.evs);
	const ivs = formatStatSpread(member.ivs);

	return (
		<article className='flex flex-col gap-4 rounded-xl border border-border/70 bg-background/60 p-5'>
			<header className='flex items-center gap-3'>
				<PokemonSprite spriteId={member.species.spriteId} name={member.species.name} size={64} />
				<div className='flex flex-col'>
					<span className='font-heading text-lg'>{member.nickname ?? member.species.name}</span>
					{member.nickname && <span className='text-xs text-muted'>{member.species.name}</span>}
					<span className='text-xs text-subtle'>{member.species.types.join(' / ')}</span>
				</div>
			</header>
			<dl className='grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm'>
				<MonoLabel>Item</MonoLabel>
				<dd>{member.item ?? '—'}</dd>
				<MonoLabel>Ability</MonoLabel>
				<dd>{member.ability ?? '—'}</dd>
				<MonoLabel>Nature</MonoLabel>
				<dd>{member.nature ?? '—'}</dd>
				{evs && (
					<>
						<MonoLabel>EVs</MonoLabel>
						<dd>{evs}</dd>
					</>
				)}
				{ivs && (
					<>
						<MonoLabel>IVs</MonoLabel>
						<dd>{ivs}</dd>
					</>
				)}
			</dl>
			<ul className='grid grid-cols-2 gap-1.5 text-sm'>
				{member.moves.map((move) => (
					<li key={move} className='rounded-md bg-surface-raised px-2.5 py-1.5'>
						{move}
					</li>
				))}
			</ul>
		</article>
	);
};
