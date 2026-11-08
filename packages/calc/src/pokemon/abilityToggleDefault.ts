const OFF_BY_DEFAULT = [
	'Flash Fire',
	'Plus',
	'Minus',
	'Trace',
	'Stakeout',
	'Sand Spit',
	'Battle Bond',
	'Electromorphosis',
	'Wind Power',
	'Seed Sower',
];
const ON_BY_DEFAULT = [
	'Intimidate',
	'Slow Start',
	'Protean',
	'Libero',
	'Intrepid Sword',
	'Dauntless Shield',
	'Supersweet Syrup',
];

/** Whether an ability that may or may not be active starts on; null for any other ability. */
export const abilityToggleDefault = (ability: string) => {
	if (OFF_BY_DEFAULT.includes(ability)) {
		return false;
	}
	return ON_BY_DEFAULT.includes(ability) ? true : null;
};
