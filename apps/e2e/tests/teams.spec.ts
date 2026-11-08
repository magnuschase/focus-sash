import { expect } from '@playwright/test';
import { showdownExport } from './support/showdownExport';
import { signUp } from './support/signUp';
import { toasts } from './support/toasts';
import { test } from './support/test';

test('imports a team from Showdown export text and opens it', async ({ page }) => {
	await signUp(page, 'team');
	await page.goto('/teams');
	// The newest format is picked once the formats load.
	await expect(page.getByRole('combobox', { name: 'Format' })).not.toHaveText('Pick a format');

	await page.getByRole('tab', { name: 'paste text' }).click();
	await page
		.getByLabel('Showdown export')
		.fill(
			showdownExport(['Incineroar', 'Amoonguss', 'Garchomp', 'Kingambit', 'Pelipper', 'Archaludon'])
		);
	await page.getByLabel('Name').fill('E2E Rain');
	await page.getByRole('button', { name: 'Import team' }).click();

	await expect(toasts(page).getByText('Imported E2E Rain')).toBeVisible();
	// The team's page goes on to its games.
	await expect(page).toHaveURL(/\/teams\/[0-9a-f-]{36}\/games$/);
	await expect(page.getByRole('img', { name: 'Archaludon' }).first()).toBeVisible();
});

test('refuses a paste with a Pokémon the dex does not know', async ({ page }) => {
	await signUp(page, 'unknown');
	await page.goto('/teams');
	// The newest format is picked once the formats load.
	await expect(page.getByRole('combobox', { name: 'Format' })).not.toHaveText('Pick a format');

	await page.getByRole('tab', { name: 'paste text' }).click();
	await page.getByLabel('Showdown export').fill(showdownExport(['Incineroar', 'Missingno']));
	await page.getByRole('button', { name: 'Import team' }).click();

	await expect(toasts(page).getByText('Unknown species: Missingno')).toBeVisible();
	await expect(page).toHaveURL(/\/teams$/);
});
