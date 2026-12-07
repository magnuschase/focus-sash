/**
 * Where the official team list (`public/team-list/team-list.pdf`) has its lines and boxes, in
 * points from the top left corner of the page. A new version of the form needs new numbers.
 */
export const TEAM_LIST_LAYOUT = {
	/** The player's details: the left column is on both pages, the right one only on the staff's. */
	details: {
		left: { x: 144, width: 164 },
		right: { x: 437, width: 152 },
	},
	/** The middle of the month, day and year of birth, between the form's slashes. */
	birthDate: [456, 509, 566],
	/** The middle of each age division's box. */
	divisions: { juniors: 477.6, seniors: 533.3, masters: 582.9 },
	/** The left edge of both columns of Pokémon. */
	columns: [17.6, 309.8],
	/** From the edge of its column: where a Pokémon's values start, and end with and without stats. */
	value: { start: 72, end: 276, endBesideStats: 226 },
	/** From the edge of its column: the middle of a stat, right of its label. */
	stat: 259,
	staff: {
		/** The lines under the player's details. */
		detailLines: [89.1, 110.4, 131.8, 156.3],
		divisionMiddles: { juniors: 83.2, seniors: 82.8, masters: 81.8 },
		/** The lines around the eight rows of a Pokémon, for each of the three rows of them. */
		rowLines: [
			[160.7, 192.4, 215.5, 238.7, 261.9, 285.1, 308.2, 331.4, 354.1],
			[362.1, 393.8, 417, 440.1, 463.3, 486.4, 509.6, 532.8, 555.4],
			[563.5, 595.2, 618.3, 641.5, 664.7, 687.8, 711, 731.1, 753.8],
		],
	},
	opponents: {
		detailLines: [87.3, 108.6, 130, 154.5],
		divisionMiddles: { juniors: 81.4, seniors: 81, masters: 80 },
		rowLines: [
			[158.4, 190.1, 213.3, 236.4, 259.6, 282.8, 305.9, 329.1, 351.8],
			[359.8, 391.5, 414.7, 437.8, 461, 484.1, 507.3, 530.5, 553.1],
			[561.2, 592.9, 616.1, 639.2, 662.4, 685.5, 708.7, 731.9, 754.6],
		],
	},
} as const;
