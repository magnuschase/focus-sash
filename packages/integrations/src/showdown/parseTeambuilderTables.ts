import { TeambuilderTablesSchema } from './teambuilderTables.schema';

const START = "JSON.parse('";
const END = "')";

/**
 * Reads Showdown's teambuilder tables without running them: the file wraps one JSON document in a
 * single-quoted JavaScript string, in which only backslashes and quotes are escaped.
 */
export const parseTeambuilderTables = (text: string) => {
	const start = text.indexOf(START);
	const end = text.lastIndexOf(END);
	if (start === -1 || end <= start) {
		throw new Error('Unexpected format of the teambuilder tables');
	}
	const json = text.slice(start + START.length, end).replace(/\\(['\\])/g, '$1');
	return TeambuilderTablesSchema.parse(JSON.parse(json));
};
