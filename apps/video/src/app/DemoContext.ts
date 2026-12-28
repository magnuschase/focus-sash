import { createContext } from 'react';

export interface IDemo {
	teamId: string;
	/** The tournament match opened in the notebook. */
	matchId: string;
	/** The API's answers by address, their query sorted. */
	answers: Record<string, unknown>;
}

export const DemoContext = createContext<IDemo | null>(null);
