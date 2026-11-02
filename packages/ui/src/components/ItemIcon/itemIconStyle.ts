import type { CSSProperties } from 'react';

const SHEET_URL = 'https://play.pokemonshowdown.com/sprites/itemicons-sheet.png';
const ICON_SIZE = 24;
const ICONS_PER_ROW = 16;
const SHEET_WIDTH = 384;
const SHEET_HEIGHT = 1152;

/** Background styles that show icon `spriteNum` of Showdown's item sheet at `size` pixels. */
export const itemIconStyle = (spriteNum: number, size: number): CSSProperties => {
	const scale = size / ICON_SIZE;
	const left = (spriteNum % ICONS_PER_ROW) * ICON_SIZE * scale;
	const top = Math.floor(spriteNum / ICONS_PER_ROW) * ICON_SIZE * scale;
	return {
		width: size,
		height: size,
		backgroundImage: `url(${SHEET_URL})`,
		backgroundPosition: `-${left}px -${top}px`,
		backgroundSize: `${SHEET_WIDTH * scale}px ${SHEET_HEIGHT * scale}px`,
	};
};
