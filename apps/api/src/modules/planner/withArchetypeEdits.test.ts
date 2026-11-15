import { describe, expect, it } from 'vitest';
import { withArchetypeEdits } from './withArchetypeEdits';

const tag = (id: string, name: string) => ({ id, name, color: null });

describe('withArchetypeEdits', () => {
	it('keeps the archetypes the six fits when the user changed nothing', () => {
		expect(withArchetypeEdits([tag('sun', 'Sun'), tag('tr', 'Trick Room')], [])).toEqual([
			{ ...tag('sun', 'Sun'), assignedBy: 'AUTO' },
			{ ...tag('tr', 'Trick Room'), assignedBy: 'AUTO' },
		]);
	});

	it('leaves out what the user took off and adds what they gave, after the fitting ones', () => {
		const edits = [
			{ ...tag('tr', 'Trick Room'), hidden: true },
			{ ...tag('sun', 'Sun'), hidden: false },
			{ ...tag('fob', 'Fake Out Bros'), hidden: false },
			{ ...tag('balance', 'Balance'), hidden: false },
		];

		expect(withArchetypeEdits([tag('tr', 'Trick Room'), tag('sun', 'Sun')], edits)).toEqual([
			{ ...tag('sun', 'Sun'), assignedBy: 'USER' },
			{ ...tag('balance', 'Balance'), assignedBy: 'USER' },
			{ ...tag('fob', 'Fake Out Bros'), assignedBy: 'USER' },
		]);
	});
});
