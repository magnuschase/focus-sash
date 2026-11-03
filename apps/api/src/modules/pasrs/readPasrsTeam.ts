import { importTeam, type TeamMon } from '@focus-sash/pasrs';

/**
 * The team's six as the PASRS sheet reads them. Its `importTeam` loads a Pokepaste document, so it
 * gets the stored paste instead, with the CRLF line breaks it splits on.
 */
export const readPasrsTeam = (pasteText: string): Promise<TeamMon[]> => {
	const paste = pasteText.trim().replace(/\r?\n/g, '\r\n');
	return importTeam('', {
		fetchImpl: () => Promise.resolve({ json: () => Promise.resolve({ paste }) }),
	});
};
