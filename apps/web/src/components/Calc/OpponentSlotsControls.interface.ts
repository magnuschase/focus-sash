import type { ParsedPaste } from '@focus-sash/contracts';
import type { IOpponentSlot } from '@/lib/calc/OpponentSlot.interface';

export interface IOpponentSlotsControls {
	slots: IOpponentSlot[];
	onImport: (paste: ParsedPaste) => void;
	onSave: () => void;
	onOverwrite: (id: number) => void;
	onDelete: (id: number) => void;
}
