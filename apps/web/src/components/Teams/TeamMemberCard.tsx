import type { TeamMember } from '@focus-sash/contracts';
import { ItemIcon, MonoLabel, PokemonSprite, TypeBadge } from '@focus-sash/ui';
import { formatStatSpread } from '@/lib/formatStatSpread';
import { MemberSetDialog } from './MemberSetDialog';

/** One Pokémon of a team with its set; its nature and Stat Points can be changed. */
export const TeamMemberCard = ({ teamId, member }: { teamId: string; member: TeamMember }) => {
	const evs = formatStatSpread(member.evs);
	const ivs = formatStatSpread(member.ivs);

	return (
		<article className='flex flex-col gap-4 rounded-xl border border-border/70 bg-background/60 p-5'>
			<header className='flex items-center gap-3'>
				<PokemonSprite spriteId={member.species.spriteId} name={member.species.name} size={64} />
				<div className='flex min-w-0 flex-1 flex-col'>
					<span className='font-heading text-lg'>{member.nickname ?? member.species.name}</span>
					{member.nickname && <span className='text-xs text-muted'>{member.species.name}</span>}
					<div className='mt-1.5 flex flex-wrap gap-1.5'>
						{member.species.types.map((type) => (
							<TypeBadge key={type} type={type} />
						))}
					</div>
				</div>
				<span className='self-start'>
					<MemberSetDialog teamId={teamId} member={member} />
				</span>
			</header>
			<dl className='grid grid-cols-[auto_1fr] items-center gap-x-4 gap-y-1.5 text-sm'>
				<MonoLabel>Item</MonoLabel>
				<dd className='flex items-center gap-1.5'>
					{member.item && member.itemSpriteNum !== null && (
						// The name is printed next to it, so the icon is decorative here.
						<span aria-hidden className='flex'>
							<ItemIcon spriteNum={member.itemSpriteNum} name={member.item} />
						</span>
					)}
					{member.item ?? '—'}
				</dd>
				<MonoLabel>Ability</MonoLabel>
				<dd>{member.ability ?? '—'}</dd>
				<MonoLabel>Nature</MonoLabel>
				<dd>{member.nature ?? '—'}</dd>
				{evs && (
					<>
						<MonoLabel>SPs</MonoLabel>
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
