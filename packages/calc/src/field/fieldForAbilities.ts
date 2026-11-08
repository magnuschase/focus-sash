import type { ICalcField } from '../model/CalcField.interface';

type FieldKind = 'weather' | 'terrain';

const WEATHER_ABILITIES: Record<string, string> = {
	Drought: 'Sun',
	Drizzle: 'Rain',
	'Sand Stream': 'Sand',
	'Snow Warning': 'Snow',
	'Desolate Land': 'Harsh Sun',
	'Primordial Sea': 'Heavy Rain',
	'Delta Stream': 'Strong Winds',
	'Orichalcum Pulse': 'Sun',
};
const TERRAIN_ABILITIES: Record<string, string> = {
	'Grassy Surge': 'Grassy',
	'Misty Surge': 'Misty',
	'Electric Surge': 'Electric',
	'Psychic Surge': 'Psychic',
	'Hadron Engine': 'Electric',
};
const PRIMAL_WEATHER = ['Harsh Sun', 'Heavy Rain', 'Strong Winds'];

const setByAbility = (kind: FieldKind, ability: string, abilityOn: boolean): string | undefined => {
	if (kind === 'weather') {
		return ability === 'Sand Spit' && abilityOn ? 'Sand' : WEATHER_ABILITIES[ability];
	}
	return ability === 'Seed Sower' && abilityOn ? 'Grassy' : TERRAIN_ABILITIES[ability];
};

/** One side's ability sets the weather or the terrain, or gives it back to the other side or the user. */
const afterAbility = (
	field: ICalcField,
	kind: FieldKind,
	side: 0 | 1,
	ability: string,
	abilityOn: boolean
): ICalcField => {
	const other = side === 0 ? 1 : 0;
	const current = field[kind];
	const automatic = [...field.automatic[kind]] as [string, string];
	const manual = automatic.includes(current) && current !== '' ? field.manual[kind] : current;
	if (!field.automatic[kind].includes(current) || current === '') {
		automatic[other] = '';
	}
	const fromAbility = setByAbility(kind, ability, abilityOn);
	let next: string;
	if (fromAbility !== undefined) {
		automatic[side] = fromAbility;
		const keepsPrimal =
			kind === 'weather' &&
			PRIMAL_WEATHER.includes(current) &&
			!PRIMAL_WEATHER.includes(fromAbility) &&
			PRIMAL_WEATHER.includes(automatic[other]);
		next = keepsPrimal ? automatic[other] : fromAbility;
	} else {
		automatic[side] = '';
		next = automatic[other] !== '' ? automatic[other] : manual;
	}
	return {
		...field,
		[kind]: next,
		manual: { ...field.manual, [kind]: manual },
		automatic: { ...field.automatic, [kind]: automatic },
	};
};

/** The field after a side's ability changed: weather, terrain, auras and gas follow abilities. */
export const fieldForAbilities = (
	field: ICalcField,
	side: 0 | 1,
	abilities: [string, string],
	abilityOn: boolean
): ICalcField => {
	const ability = abilities[side];
	const afterTerrain = afterAbility(
		afterAbility(field, 'weather', side, ability, abilityOn),
		'terrain',
		side,
		ability,
		abilityOn
	);
	return {
		...afterTerrain,
		...(ability === 'Teraform Zero' ? { weather: '', terrain: '' } : {}),
		fairyAura: abilities.includes('Fairy Aura') || field.manual.fairyAura,
		darkAura: abilities.includes('Dark Aura'),
		auraBreak: abilities.includes('Aura Break'),
		neutralizingGas: abilities.includes('Neutralizing Gas'),
	};
};
