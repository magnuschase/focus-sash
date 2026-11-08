import type { ICalcField } from '../model/CalcField.interface';
import { createSideField } from './createSideField';

export const createField = (): ICalcField => ({
	format: 'Doubles',
	terrain: '',
	weather: '',
	gravity: false,
	fairyAura: false,
	darkAura: false,
	auraBreak: false,
	neutralizingGas: false,
	sides: [createSideField(), createSideField()],
	manual: { weather: '', terrain: '', fairyAura: false },
	automatic: { weather: ['', ''], terrain: ['', ''] },
});
