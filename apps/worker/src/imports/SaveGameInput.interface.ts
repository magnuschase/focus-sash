import type { IImportedGame } from './ImportedGame.interface';
import type { IImportedNotes } from './ImportedNotes.interface';

export interface ISaveGameInput {
	userId: string;
	teamId: string;
	formatId: string;
	replayId: string;
	game: IImportedGame;
	/** Notes the import brings for the game and its match, e.g. from a VS Recorder export. */
	notes?: IImportedNotes | null;
}
