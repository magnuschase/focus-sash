import type { PlanLink } from '@focus-sash/contracts';
import { describeLink, LINK_KIND, type LinkKind } from '@focus-sash/integrations';
import { CirclePlay, Link2, MonitorPlay, type LucideIcon } from 'lucide-react';

const ICONS: Record<LinkKind, LucideIcon> = {
	[LINK_KIND.ShowdownReplay]: CirclePlay,
	[LINK_KIND.Video]: MonitorPlay,
	[LINK_KIND.Web]: Link2,
};

/**
 * A plan's replays and videos as links, one a line: an icon for what each is, and what to look at
 * in it (else what it is). What it is shows on hover too.
 */
export const PlanLinks = ({ links }: { links: PlanLink[] }) =>
	links.length ? (
		<ul aria-label='Replays and videos' className='flex flex-col gap-1'>
			{links.map(({ url, note }, index) => {
				const { kind, label } = describeLink(url);
				const Icon = ICONS[kind];
				return (
					<li key={`${index}:${url}`}>
						<a
							href={url}
							target='_blank'
							rel='noreferrer'
							title={note ? `${label}: ${note}` : label}
							className='inline-flex max-w-full items-start gap-1.5 py-0.5 text-sm text-link hover:underline'
						>
							<Icon aria-hidden className='mt-0.5 size-4 shrink-0' />
							<span className='min-w-0 wrap-anywhere'>{note || label}</span>
						</a>
					</li>
				);
			})}
		</ul>
	) : null;
