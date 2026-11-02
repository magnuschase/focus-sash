import type { Format } from '@focus-sash/contracts';
import type { ComboOption } from '@focus-sash/ui';

/** "Reg M-C" */
export const formatLabel = (format: Pick<Format, 'regulation'>) => `Reg ${format.regulation}`;

export const toFormatOptions = (formats: Format[]): ComboOption[] =>
	formats
		.filter((format) => format.isActive)
		.map((format) => ({ value: format.id, label: formatLabel(format) }));

/** The newest active regulation. */
export const pickDefaultFormatId = (formats: Format[]) =>
	[...formats]
		.filter((format) => format.isActive)
		.sort((a, b) => b.regulation.localeCompare(a.regulation))[0]?.id ?? '';
