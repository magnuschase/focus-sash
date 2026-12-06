/** What applies to one side of the field. */
export interface ICalcSideField {
	protect: boolean;
	helpingHand: boolean;
	auroraVeil: boolean;
	reflect: boolean;
	lightScreen: boolean;
	tailwind: boolean;
	leechSeed: boolean;
	friendGuard: boolean;
	stealthRock: boolean;
	spikes: number;
	steelySpirit: boolean;
	saltCure: boolean;
	ingrain: boolean;
	curse: boolean;
	binding: boolean;
	charge: boolean;
	aquaRing: boolean;
	/** Its Flash Fire went off: Fire moves keep the boost after it loses the ability (a mega). */
	flashFireBoost: boolean;
	/** It has a Tatsugiri in its mouth (Commander): +2 to every stat. */
	commander: boolean;
	/** It is the only one the other's spread moves hit, so they do full damage. */
	singleTarget: boolean;
}
