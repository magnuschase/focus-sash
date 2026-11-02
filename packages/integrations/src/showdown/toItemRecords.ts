import type { IItemRecord } from './ItemRecord.interface';
import type { ShowdownItems } from './items.schema';

/** Fan-made items that never appear in official play. */
const EXCLUDED_NONSTANDARD = new Set(['CAP', 'Custom']);

/** Keeps "Past"/"Future" items: Pokémon Champions brings back mega stones and adds new ones. */
export const toItemRecords = (items: ShowdownItems): IItemRecord[] =>
	Object.entries(items).flatMap(([id, item]) => {
		if (item.isNonstandard && EXCLUDED_NONSTANDARD.has(item.isNonstandard)) {
			return [];
		}
		const megaForms = item.megaStone ? Object.values(item.megaStone) : [];
		return [
			{
				id,
				num: item.num ?? 0,
				name: item.name,
				spriteNum: item.spritenum ?? 0,
				megaEvolvesTo: megaForms[0] ?? null,
				isNonstandard: item.isNonstandard ?? null,
			},
		];
	});
