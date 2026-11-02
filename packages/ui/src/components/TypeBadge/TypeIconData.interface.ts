export interface ITypeIconData {
	/** The type's colour, also used for the badge tint. */
	color: string;
	/** SVG path data in a 256×256 view box, painted in order. */
	shapes: Array<{ d: string; cutout?: boolean }>;
}
