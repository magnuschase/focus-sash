export interface IMoveResult {
	moveName: string;
	/** Damage as a share of the target's HP, with any recoil or healing: "12.5 - 15.1%". */
	percentText: string;
	maxPercent: number;
	/** "Attacker Move vs. Defender: 25-30 (12.5 - 15.1%) -- guaranteed 7HKO". */
	summary: string;
	/** Every damage roll: "(25, 26, …)". */
	rollsText: string;
	minDamage: number;
	maxDamage: number;
}
