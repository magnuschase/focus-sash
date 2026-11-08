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

test('runs a calc for a game and saves the result to its notes', async ({ page }) => {
	await signUp(page, 'notebook-calc');
	const teamId = await importTeam(page, 'E2E Notebook Calc');
	await page.goto(`/teams/${teamId}/matches/new`);
	await page.getByRole('button', { name: 'Team sheet' }).click();
	await page
		.getByLabel('Their team: a pokepast.es link or the export text')
		.fill(showdownExport(['Charizard', 'Torkoal', 'Venusaur', 'Incineroar']));
	await page.getByRole('button', { name: 'Fill the opponent team' }).click();
	await expect(page.getByRole('combobox', { name: 'Pokémon #2' })).toContainText('Torkoal');

	await page.getByRole('button', { name: 'Damage calc for game 1' }).click();

	const dialog = page.getByRole('dialog');
	await expect(dialog.getByRole('combobox', { name: 'Pokémon 1 set' })).toContainText(
		'Garchomp (your team)'
	);
	await expect(dialog.getByRole('combobox', { name: 'Pokémon 2 set' })).toContainText(
		'Charizard (opponent)'
	);
	await dialog.getByRole('button', { name: 'Load Torkoal' }).click();
	await expect(dialog.getByRole('combobox', { name: 'Pokémon 2 set' })).toContainText(
		'Torkoal (opponent)'
	);

	// The list of a combobox has to scroll inside the dialog.
	await dialog.getByRole('combobox', { name: 'Move 1', exact: true }).first().click();
	const list = page.locator('[cmdk-list]');
	await list.hover();
	await page.mouse.wheel(0, 400);
	await expect
		.poll(() => list.evaluate((element: { scrollTop: number }) => element.scrollTop))
		.toBeGreaterThan(0);
	await page.keyboard.press('Escape');

	await dialog.getByRole('button', { name: 'Save to game notes' }).click();
	await page.getByRole('button', { name: 'Close' }).click();

	await expect(page.getByLabel('Notes').first()).toHaveValue(/ vs\. /);
});

test('keeps the Stat Points noted for the opponent team', async ({ page }) => {
	await signUp(page, 'notebook-points');
	const teamId = await importTeam(page, 'E2E Notebook Points');
	await page.goto(`/teams/${teamId}/matches/new`);
	await page.getByRole('textbox', { name: 'Opponent' }).fill('E2E Spreads');
	await page.getByRole('radio', { name: 'Bo1' }).click();
	await page.getByRole('button', { name: 'Team sheet' }).click();
	await page
		.getByLabel('Their team: a pokepast.es link or the export text')
		.fill('Charizard @ Charizardite Y\nAbility: Blaze\nEVs: 32 HP / 32 Spe\n- Heat Wave\n');
	await page.getByRole('button', { name: 'Fill the opponent team' }).click();
	const hp = page.getByRole('spinbutton', { name: 'HP Stat Points of #1 (Charizard)' });
	await expect(hp).toHaveValue('32');
	await page.getByRole('spinbutton', { name: 'Def Stat Points of #1 (Charizard)' }).fill('2');
	await page.getByRole('radio', { name: 'Won' }).first().click();
	await page.getByRole('button', { name: 'Save note' }).click();
	await expect(page).toHaveURL(new RegExp(`/teams/${teamId}/matches$`));

	const list = await page.request.get(`/api/v1/matches?teamId=${teamId}&page=1&pageSize=1`);
	const { items } = (await list.json()) as { items: Array<{ id: string }> };
	await page.goto(`/teams/${teamId}/matches/${items[0]?.id ?? ''}`);

	await expect(hp).toHaveValue('32');
	await expect(
		page.getByRole('spinbutton', { name: 'Def Stat Points of #1 (Charizard)' })
	).toHaveValue('2');
});
