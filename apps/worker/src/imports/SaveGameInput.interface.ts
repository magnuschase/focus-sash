import type { IImportedGame } from './ImportedGame.interface';

export interface ISaveGameInput {
	userId: string;
	teamId: string;
	formatId: string;
	replayId: string;
	game: IImportedGame;
}
