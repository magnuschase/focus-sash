import type { ReactNode } from 'react';

/** A page of running text: headings, paragraphs, lists and links styled from here. */
export const PublicDocument = ({
	title,
	updated,
	children,
}: {
	title: string;
	updated?: string;
	children: ReactNode;
}) => (
	<article className='rounded-card border border-border/70 bg-surface/85 p-6 text-sm leading-relaxed backdrop-blur sm:p-10 sm:text-base [&_a]:text-link [&_a:hover]:underline [&_h2]:mt-10 [&_h2]:font-heading [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_h2]:text-foreground [&_li]:mt-2 [&_ol]:mt-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_p]:mt-3 [&_strong]:font-medium [&_strong]:text-foreground [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5'>
		<h1 className='font-heading text-3xl font-semibold tracking-tight text-foreground'>{title}</h1>
		{updated && <p className='mt-2 font-mono text-xs text-muted'>Last updated {updated}</p>}
		{children}
	</article>
);
