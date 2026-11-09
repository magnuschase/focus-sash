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

test('runs calcs against a planned team and adds them to its notes', async ({ page, context }) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	await signUp(page, 'planner-calc');
	const teamId = await importTeam(page, 'E2E Planner Calc');
	await page.goto(`/teams/${teamId}/planner/new`);
	await page.getByRole('textbox', { name: 'Name' }).fill('E2E Calc Sun');
	await fillFromPaste(page);

	// While the team is being written: into the form's notes.
	await page.getByRole('button', { name: 'Damage calc against this team' }).click();
	const dialog = page.getByRole('dialog');
	await expect(dialog.getByRole('combobox', { name: 'Pokémon 2 set' })).toContainText(
		'Charizard (opponent)'
	);
	await expect(dialog.getByRole('spinbutton', { name: 'HP Stat Points' }).nth(1)).toHaveValue('32');
	await dialog.getByRole('button', { name: 'Add to team notes' }).click();
	await dialog.getByRole('button', { name: 'Close' }).click();
	await expect(page.getByLabel('Notes on this team')).toHaveValue(/ vs\. /);
	await page.getByRole('button', { name: 'Add to the planner' }).click();
	await expect(page).toHaveURL(new RegExp(`/teams/${teamId}/planner$`));

	// From its card: straight into what is saved, more than once.
	await page.getByRole('button', { name: 'Damage calc against E2E Calc Sun' }).click();
	await dialog.getByRole('button', { name: 'Copy', exact: true }).click();
	await expect(page.getByText('Copied the result')).toBeVisible();
	const add = dialog.getByRole('button', { name: 'Add to team notes' });
	const adding = page.waitForResponse((response) => response.request().method() === 'PATCH');
	await add.click();
	expect((await adding).ok()).toBe(true);
	await expect(add).toBeEnabled();
	const addingAgain = page.waitForResponse((response) => response.request().method() === 'PATCH');
	await add.click();
	expect((await addingAgain).ok()).toBe(true);
	await dialog.getByRole('button', { name: 'Close' }).click();

	const notes = await page.locator('article p.whitespace-pre-wrap').first().textContent();
	expect(notes?.split('\n')).toHaveLength(3);
});

test('takes a team from an official tournament on Pokedata', async ({ page }) => {
	const askedLimitless: string[] = [];
	await page.route(/\/api\/v1\/tournaments\/limitless\?/, (route) => {
		askedLimitless.push(route.request().url());
		return route.abort();
	});
	await page.route(/\/api\/v1\/tournaments\/pokedata\?/, (route) =>
		route.fulfill({
			json: {
				items: [
					{
						externalId: '1000080',
						name: '2027 Gdansk Regional',
						url: 'https://www.pokedata.ovh/standings2/1000080/Masters',
						startsAt: '2026-10-31T12:00:00.000Z',
						tournamentId: null,
					},
				],
				page: 1,
				pageSize: 8,
				hasMore: false,
			},
		})
	);
	await page.route(/\/api\/v1\/tournaments\/pokedata\/1000080\/standings/, (route) =>
		route.fulfill({
			json: {
				tournament: {
					externalId: '1000080',
					name: '2027 Gdansk Regional',
					url: 'https://www.pokedata.ovh/standings2/1000080/Masters',
					startsAt: '2026-10-31T12:00:00.000Z',
					players: 758,
				},
				items: [
					{
						player: 'Ana Lima [BR]',
						name: 'Ana Lima',
						placing: 1,
						record: { wins: 14, losses: 2, ties: 0 },
						team: [
							{
								mon: { speciesId: 'charizard', name: 'Charizard', spriteId: 'charizard' },
								item: 'Charizardite Y',
								ability: 'Blaze',
								nature: 'Timid',
								moves: ['Heat Wave'],
							},
						],
					},
				],
				page: 1,
				pageSize: 10,
				total: 1,
			},
		})
	);
	await signUp(page, 'planner-official');
	const teamId = await importTeam(page, 'E2E Official');
	await page.goto(`/teams/${teamId}/planner`);

	await page.getByRole('button', { name: 'From a tournament' }).click();
	const dialog = page.getByRole('dialog');
	await dialog.getByRole('button', { name: /2027 Gdansk Regional/ }).click();
	await dialog.getByRole('link', { name: /Ana Lima/ }).click();

	await expect(page).toHaveURL(/fromTournament=1000080/);
	await expect(page.getByRole('textbox', { name: 'Name' })).toHaveValue(
		'Ana Lima · #1 2027 Gdansk Regional'
	);
	await page.getByRole('button', { name: 'Add to the planner' }).click();
	await expect(page).toHaveURL(new RegExp(`/teams/${teamId}/planner$`));
	await expect(page.getByText('Ana Lima · #1 2027 Gdansk Regional')).toBeVisible();
	expect(askedLimitless).toEqual([]);
});
