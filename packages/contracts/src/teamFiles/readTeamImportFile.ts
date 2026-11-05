import {
	VsRecorderExportSchema,
	type VsRecorderExport,
} from '../vsRecorder/vsRecorderExport.schema';
import { TEAM_FILE_KIND, TeamFileSchema, type TeamFile } from './teamFile.schema';

/** What a file to import turned out to be. */
export type ReadTeamImportFile =
	| { kind: 'app'; file: TeamFile }
	| { kind: 'vsRecorder'; data: VsRecorderExport }
	| { kind: 'invalid'; reason: string };

/**
 * What a file to import is: a Focus Sash team file or a VS Recorder export, read and checked as
 * the API will; null without any text.
 */
export const readTeamImportFile = (text: string): ReadTeamImportFile | null => {
	if (!text.trim()) {
		return null;
	}
	let json: unknown;
	try {
		json = JSON.parse(text);
	} catch {
		return { kind: 'invalid', reason: 'This is not JSON.' };
	}
	if (typeof json === 'object' && json !== null && 'kind' in json && json.kind === TEAM_FILE_KIND) {
		const file = TeamFileSchema.safeParse(json);
		return file.success
			? { kind: 'app', file: file.data }
			: { kind: 'invalid', reason: 'This team file is damaged or from a newer version.' };
	}
	const data = VsRecorderExportSchema.safeParse(json);
	return data.success
		? { kind: 'vsRecorder', data: data.data }
		: {
				kind: 'invalid',
				reason: 'This is neither a Focus Sash team file nor a VS Recorder export.',
			};
};
