import type { MatchResult, MatchSource } from '@focus-sash/contracts';
import type { INotebookMon } from '../Notebook/NotebookMon.interface';

/** The filters of a team's games and matches, as the fields hold them. */
export interface IGameFilterValues {
	result: MatchResult | null;
	/** Only Bo1 games or only Bo3 sets. */
	bestOf: 1 | 3 | null;
	source: MatchSource | null;
	/** Tags (archetypes) the match has one of; any match when none. */
	archetypeIds: string[];
	/** Words of the opponent's name, the tournament's or the match's title. */
	opponent: string;
	/** Every one of them on the opponent's side. */
	opponentPokemon: INotebookMon[];
}
