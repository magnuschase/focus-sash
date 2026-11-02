import JSON5 from 'json5';
import { ShowdownItemsSchema, type ShowdownItems } from './items.schema';

const PREFIX = /^\s*exports\.BattleItems\s*=\s*/;

/**
 * Showdown ships items as a JavaScript file (`exports.BattleItems = {…};`) whose object literal has
 * unquoted keys. It is parsed as JSON5 data — never evaluated — and then validated.
 */
export const parseShowdownItems = (source: string): ShowdownItems => {
	if (!PREFIX.test(source)) {
		throw new Error('Unexpected items.js format: missing "exports.BattleItems ="');
	}
	const literal = source.replace(PREFIX, '').trim().replace(/;$/, '');
	return ShowdownItemsSchema.parse(JSON5.parse(literal));
};
