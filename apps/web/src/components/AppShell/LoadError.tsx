import { Card, CardDescription, CardTitle } from '@focus-sash/ui';

/** Stands in for a page or report whose data could not be loaded. */
export const LoadError = ({ what }: { what: string }) => (
	<Card>
		<CardTitle>{`Could not load ${what}`}</CardTitle>
		<CardDescription className='mt-2'>Try again in a moment.</CardDescription>
	</Card>
);
