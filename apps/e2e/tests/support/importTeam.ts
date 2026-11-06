import { expect, type Page } from '@playwright/test';
import { FORMAT } from './FORMAT';
import { showdownExport } from './showdownExport';

const SIX = ['Garchomp', 'Kingambit', 'Sneasler', 'Amoonguss', 'Basculegion', 'Gholdengo'];

/** Imports a team for the signed-in user through the API. Returns its id. */
export const importTeam = async (page: Page, name: string) => {
	const response = await page.request.post('/api/v1/teams', {
		data: { formatId: FORMAT, name, pasteText: showdownExport(SIX) },
	});
	expect(response.ok()).toBe(true);
	return ((await response.json()) as { id: string }).id;
};
