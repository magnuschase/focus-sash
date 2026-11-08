import { expect } from '@playwright/test';
import { importTeam } from './support/importTeam';
import { signUp } from './support/signUp';
import { test } from './support/test';

const PASTE = [
	'Charizard @ Charizardite Y',
	'Ability: Blaze',
	'EVs: 32 HP / 2 Def / 32 Spe',
	'Timid Nature',
	'- Heat Wave',
	'',
	'Torkoal',
	'Ability: Drought',
	'- Eruption',
].join('\n');

const fillFromPaste = async (page: import('@playwright/test').Page) => {
	await page.getByRole('button', { name: 'Team sheet' }).click();
	await page.getByLabel('Their team: a pokepast.es link or the export text').fill(PASTE);
	await page.getByRole('button', { name: 'Fill the opponent team' }).click();
};

test('keeps the Stat Points of a pasted opposing team', async ({ page }) => {
	await signUp(page, 'planner');
	const teamId = await importTeam(page, 'E2E Planner');
	await page.goto(`/teams/${teamId}/planner/new`);

	await page.getByRole('textbox', { name: 'Name' }).fill('E2E Sun');
	await fillFromPaste(page);
	const hp = page.getByRole('spinbutton', { name: 'HP Stat Points of #1 (Charizard)' });
	await expect(hp).toHaveValue('32');
	await page.getByRole('spinbutton', { name: 'Atk Stat Points of #2 (Torkoal)' }).fill('12');
	await page.getByRole('button', { name: 'Add to the planner' }).click();

	await expect(page).toHaveURL(new RegExp(`/teams/${teamId}/planner$`));
	await expect(page.getByText('32 HP / 2 Def / 32 Spe')).toBeVisible();
	await expect(page.getByText('12 Atk')).toBeVisible();
});
