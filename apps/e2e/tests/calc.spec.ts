import { expect } from '@playwright/test';
import { importTeam } from './support/importTeam';
import { signUp } from './support/signUp';
import { test } from './support/test';

test('starts from the active team and follows what changes', async ({ page }) => {
	await signUp(page, 'calc');
	await importTeam(page, 'E2E Calc');

	await page.goto('/calc');

	const firstSet = page.getByRole('combobox', { name: 'Pokémon 1 set' });
	await expect(firstSet).toContainText('Garchomp (your team)');
	await expect(
		page.getByRole('button', { name: 'Amoonguss is not in Champions' }).first()
	).toBeDisabled();
	await page.getByRole('button', { name: 'Load Kingambit' }).first().click();
	await expect(firstSet).toContainText('Kingambit (your team)');
	await expect(page.getByText("Kingambit's moves")).toBeVisible();

	await page.getByRole('combobox', { name: 'Move 1', exact: true }).first().click();
	await page.getByPlaceholder('Search…').fill('Hydro Pump');
	await page.getByRole('option', { name: 'Hydro Pump' }).click();

	const row = page.getByRole('button', { name: /^Hydro Pump/ });
	const withoutRain = await row.textContent();
	await page.getByRole('radio', { name: 'Rain' }).click();
	await expect(row).not.toHaveText(withoutRain ?? '');
});

test('offers a blank calculator without a team', async ({ page }) => {
	await signUp(page, 'calc-empty');

	await page.goto('/calc');

	await expect(page.getByRole('combobox', { name: 'Pokémon 1 set' })).toContainText('Aegislash');
	await expect(page.getByRole('button', { name: /^Load / })).toHaveCount(0);
});
