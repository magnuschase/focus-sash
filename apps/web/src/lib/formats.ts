import type { Format } from '@focus-sash/contracts';
import type { ComboOption } from '@focus-sash/ui';

/** "Reg M-C" / "Reg M-C · Bo3" */
export const formatLabel = (format: Pick<Format, 'regulation' | 'bestOf'>) =>
	`Reg ${format.regulation}${format.bestOf === 3 ? ' · Bo3' : ''}`;

export const toFormatOptions = (formats: Format[]): ComboOption[] =>
	formats
		.filter((format) => format.isActive)
		.map((format) => ({ value: format.id, label: formatLabel(format) }));

/** Newest regulation, best-of-one first. */
export const pickDefaultFormatId = (formats: Format[]) =>
	[...formats]
		.filter((format) => format.isActive)
		.sort((a, b) => b.regulation.localeCompare(a.regulation) || a.bestOf - b.bestOf)[0]?.id ?? '';
