/** VS Recorder's public link to a team shared by code. */
export const vsRecorderExportUrl = (code: string) =>
	`https://api.vsrecorder.app/api/export/${encodeURIComponent(code.trim().toUpperCase())}`;
