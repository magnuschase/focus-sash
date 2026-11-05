/** What archetype scoring knows of an opponent team. */
export interface IScoredTeam {
	/** Its six, as team preview shows it. */
	six: string[];
	/** The Mega forms it showed (see findShownMegas). */
	megas: string[];
}
