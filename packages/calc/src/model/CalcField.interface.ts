import type { ICalcSideField } from './CalcSideField.interface';

export interface ICalcField {
	format: 'Singles' | 'Doubles';
	terrain: string;
	weather: string;
	gravity: boolean;
	fairyAura: boolean;
	darkAura: boolean;
	auraBreak: boolean;
	neutralizingGas: boolean;
	sides: [ICalcSideField, ICalcSideField];
	/** What the user picked by hand, to go back to when the ability that overrode it leaves. */
	manual: { weather: string; terrain: string; fairyAura: boolean };
	/** What each side's ability set, while it stands. */
	automatic: { weather: [string, string]; terrain: [string, string] };
}
