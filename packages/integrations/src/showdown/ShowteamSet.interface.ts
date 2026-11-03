/**
 * One Pokémon of an open team sheet as a replay's `|showteam|` line has it. Names are packed
 * (spaces and punctuation left out, e.g. "CharizarditeY", "ExpandingForce").
 */
export interface IShowteamSet {
	/** Its species, e.g. "Urshifu-Rapid-Strike". */
	species: string;
	item: string | null;
	ability: string | null;
	moves: string[];
	nature: string | null;
}
