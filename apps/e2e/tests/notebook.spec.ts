import { expect } from '@playwright/test';
import { importTeam } from './support/importTeam';
import { showdownExport } from './support/showdownExport';
import { signUp } from './support/signUp';
import { test } from './support/test';

test('notes a match by hand and finds it among the team’s matches', async ({ page }) => {
	await signUp(page, 'notebook');
	const teamId = await importTeam(page, 'E2E Notebook');
	await page.goto(`/teams/${teamId}/matches/new`);

	await page.getByRole('textbox', { name: 'Opponent' }).fill('E2E Rival');
	await page.getByRole('radio', { name: 'Bo1' }).click();
	// The button is the "Team sheet" field.
	await page.getByRole('button', { name: 'Team sheet' }).click();
	await page
		.getByLabel('Their team: a pokepast.es link or the export text')
		.fill(showdownExport(['Charizard', 'Torkoal', 'Venusaur', 'Incineroar']));
	await page.getByRole('button', { name: 'Fill the opponent team' }).click();
	await expect(page.getByRole('combobox', { name: 'Pokémon #2' })).toContainText('Torkoal');

	await page.getByRole('radio', { name: 'Won' }).first().click();
	await page.getByRole('button', { name: 'Save note' }).click();

	await expect(page).toHaveURL(new RegExp(`/teams/${teamId}/matches$`));
	await expect(page.getByText('E2E Rival')).toBeVisible();
});
