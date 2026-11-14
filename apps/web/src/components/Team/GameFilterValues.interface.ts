import type { MatchResult, MatchSource } from '@focus-sash/contracts';
import type { INotebookMon } from '../Notebook/NotebookMon.interface';

/** The filters of a team's games and matches, as the fields hold them. */
export interface IGameFilterValues {
	result: MatchResult | null;
	/** Only Bo1 games or only Bo3 sets. */
	bestOf: 1 | 3 | null;
	source: MatchSource | null;
	/** One of the match's archetype tags. */
	archetypeId: string | null;
	/** Part of the opponent's name or of the tournament's. */
	opponent: string;
	/** Every one of them on the opponent's side. */
	opponentPokemon: INotebookMon[];
	/** Part of the match's title. */
	title: string;
}
