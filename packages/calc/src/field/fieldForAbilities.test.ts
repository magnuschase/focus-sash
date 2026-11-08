import { describe, expect, it } from 'vitest';
import { createField } from './createField';
import { fieldForAbilities } from './fieldForAbilities';

describe('fieldForAbilities', () => {
	it('sets the weather of an ability', () => {
		expect(fieldForAbilities(createField(), 0, ['Drizzle', ''], false).weather).toBe('Rain');
	});

	it('goes back to what the user picked when the ability leaves', () => {
		const picked = { ...createField(), weather: 'Sand' };
		const rain = fieldForAbilities(picked, 0, ['Drizzle', ''], false);

		expect(fieldForAbilities(rain, 0, ['Levitate', ''], false).weather).toBe('Sand');
	});

	it("falls back to the other side's ability", () => {
		const both = fieldForAbilities(
			fieldForAbilities(createField(), 0, ['Drizzle', ''], false),
			1,
			['Drizzle', 'Drought'],
			false
		);

		expect(both.weather).toBe('Sun');
		expect(fieldForAbilities(both, 1, ['Drizzle', 'Levitate'], false).weather).toBe('Rain');
	});

	it('sets terrain, and auras only while an ability has them', () => {
		const field = fieldForAbilities(createField(), 1, ['', 'Electric Surge'], false);

		expect(field.terrain).toBe('Electric');
		expect(fieldForAbilities(field, 0, ['Fairy Aura', ''], false).fairyAura).toBe(true);
		expect(fieldForAbilities(field, 0, ['Levitate', ''], false).fairyAura).toBe(false);
	});

	it('needs Seed Sower to be active', () => {
		expect(fieldForAbilities(createField(), 0, ['Seed Sower', ''], false).terrain).toBe('');
		expect(fieldForAbilities(createField(), 0, ['Seed Sower', ''], true).terrain).toBe('Grassy');
	});
});
