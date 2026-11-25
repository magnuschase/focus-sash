import type { LinkKind } from './LinkKind.enum';

/** A link as it is shown: what it points at, and a short name for it, e.g. "YouTube · from 12:34". */
export interface ILinkDescription {
	kind: LinkKind;
	label: string;
}
