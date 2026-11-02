import { CursorGridBackground, MonoLabel } from '@focus-sash/ui';

export interface IComingSoonProps {
	title: string;
	stage: number;
	description: string;
}

/** Placeholder for modules that land in later stages of the plan. */
export const ComingSoon = ({ title, stage, description }: IComingSoonProps) => (
	<CursorGridBackground className='min-h-[60dvh]'>
		<div className='flex min-h-[60dvh] flex-col items-center justify-center gap-4 px-6 text-center'>
			<MonoLabel className='text-accent-soft'>stage {stage}</MonoLabel>
			<h1 className='font-sans text-4xl font-semibold tracking-tight'>{title}</h1>
			<p className='max-w-lg text-sm leading-relaxed text-muted'>{description}</p>
		</div>
	</CursorGridBackground>
);
