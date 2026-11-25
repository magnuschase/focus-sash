import type { PlanLink } from '@focus-sash/contracts';
import { describeLink, LINK_KIND, type LinkKind } from '@focus-sash/integrations';
import { ExternalLink, Link2, MonitorPlay, Swords, type LucideIcon } from 'lucide-react';

const ICONS: Record<LinkKind, LucideIcon> = {
	[LINK_KIND.ShowdownReplay]: Swords,
	[LINK_KIND.Video]: MonitorPlay,
	[LINK_KIND.Web]: Link2,
};

/**
 * A plan's replays and videos as rows big enough to tap in a tournament: what to look at in each
 * (else what it is), and what it is under the note.
 */
export const PlanLinks = ({ links }: { links: PlanLink[] }) =>
	links.length ? (
		<ul aria-label='Replays and videos' className='flex flex-col gap-1.5'>
			{links.map(({ url, note }, index) => {
				const { kind, label } = describeLink(url);
				const Icon = ICONS[kind];
				return (
					<li key={`${index}:${url}`}>
						<a
							href={url}
							target='_blank'
							rel='noreferrer'
							className='flex min-h-11 items-center gap-3 rounded-lg border border-border/70 bg-background/60 px-3 py-2 text-sm transition-colors hover:bg-surface-raised focus-visible:ring-[3px] focus-visible:ring-accent/25 focus-visible:outline-none'
						>
							<Icon aria-hidden className='size-4 shrink-0 text-muted' />
							<span className='flex min-w-0 flex-1 flex-col'>
								<span className='wrap-anywhere text-foreground'>{note || label}</span>
								{note && (
									<span className='truncate font-mono text-[0.65rem] tracking-wider text-subtle uppercase'>
										{label}
									</span>
								)}
							</span>
							<ExternalLink aria-hidden className='size-3.5 shrink-0 text-subtle' />
						</a>
					</li>
				);
			})}
		</ul>
	) : null;
