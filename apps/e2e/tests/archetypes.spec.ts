import { expect } from '@playwright/test';
import { importTeam } from './support/importTeam';
import { noteMatch } from './support/noteMatch';
import { signUp } from './support/signUp';
import { toasts } from './support/toasts';
import { test } from './support/test';

test('adds a coloured archetype that tags the matches it fits', async ({ page }) => {
	await signUp(page, 'archetype');
	const teamId = await importTeam(page, 'E2E Archetypes');
	await noteMatch(page, teamId, 'E2E Sun Player', ['torkoal', 'venusaur', 'incineroar']);

	await page.goto('/archetypes');
	await page.getByRole('button', { name: 'Add an archetype' }).click();
	await page.getByLabel('Name').fill('E2E Sun');
	await page.getByRole('radio', { name: 'Amber' }).click();
	await page.getByRole('combobox', { name: 'Pokémon of row 1' }).click();
	await page.getByPlaceholder('Search the dex…').fill('Torkoal');
	await page.getByRole('option', { name: 'Torkoal' }).click();
	await page.keyboard.press('Escape');
	await page.getByLabel('Tag at').fill('2');
	await page.getByRole('button', { name: 'Add archetype' }).click();

	await expect(toasts(page).getByText('Archetype added; matches tagged')).toBeVisible();
	await expect(page.getByText('1 match tagged')).toBeVisible();

	await page.goto(`/teams/${teamId}/matches`);
	await expect(page.getByRole('list', { name: 'Archetypes' }).getByText('E2E Sun')).toBeVisible();
});
