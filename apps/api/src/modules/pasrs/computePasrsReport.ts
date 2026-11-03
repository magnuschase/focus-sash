import {
	leadCombos,
	matchByMatch,
	matchups,
	megaStats,
	moveUsage,
	overall,
	toPlayerGame,
	usage,
	type FormsTable,
	type RawGame,
	type TeamMon,
} from '@focus-sash/pasrs';

export interface IPasrsGame {
	raw: RawGame;
	/** The user's name in this replay; null when it cannot be told. */
	playerName: string | null;
}

/**
 * The PASRS sheet's report, computed by its verbatim port over the games (oldest first). Mega stats
 * use the port's corrected comparison: the sheet's own never matches a mega evolution.
 */
export const computePasrsReport = (games: IPasrsGame[], team: TeamMon[], forms: FormsTable) => {
	const playerGames = games.map(({ raw, playerName }, index) =>
		toPlayerGame(raw, playerName ? [playerName] : [], index + 1)
	);
	return {
		games: playerGames,
		team,
		overall: overall(playerGames),
		usage: usage(playerGames, team, 'playerUsed'),
		leadUsage: usage(playerGames, team, 'playerLeads'),
		megas: megaStats(playerGames, team, true),
		leadCombos: leadCombos(playerGames, team),
		matchups: matchups(playerGames),
		moves: moveUsage(playerGames, team, forms),
		matchByMatch: matchByMatch(playerGames),
	};
};

export type PasrsComputation = ReturnType<typeof computePasrsReport>;
