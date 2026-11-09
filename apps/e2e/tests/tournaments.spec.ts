import { expect } from '@playwright/test';
import { signUp } from './support/signUp';
import { test } from './support/test';

test('lists Limitless tournaments only for a search', async ({ page }) => {
	const searches: (string | null)[] = [];
	await page.route(/\/api\/v1\/tournaments\/limitless\?/, (route) => {
		searches.push(new URL(route.request().url()).searchParams.get('q'));
		return route.fulfill({
			json: {
				items: [
					{
						externalId: 'e2e-cup',
						name: 'E2E Cup',
						url: 'https://play.limitlesstcg.com/tournament/e2e-cup',
						startsAt: '2026-11-08T10:00:00.000Z',
						players: 16,
						tournamentId: null,
					},
				],
				page: 1,
				pageSize: 10,
				hasMore: false,
			},
		});
	});
	await signUp(page, 'limitless');
	await page.goto('/tours');

	const list = page.locator('section').filter({ hasText: 'on limitless' });
	const prompt = list.getByText('Search to see tournaments');
	const result = list.getByRole('link', { name: 'E2E Cup' });
	const search = list.getByPlaceholder('Tournament name');
	await expect(prompt).toBeVisible();
	await expect(result).toBeHidden();

	await search.fill('cup');
	await expect(result).toBeVisible();
	await expect(prompt).toBeHidden();

	await search.fill('');
	await expect(prompt).toBeVisible();
	await expect(result).toBeHidden();
	expect(searches).toEqual(['cup']);
});

test('finds an official tournament on Pokedata and starts its import', async ({ page }) => {
	const link = 'https://www.pokedata.ovh/standings2/1000080/Masters';
	await page.route(/\/api\/v1\/tournaments\/pokedata\?/, (route) =>
		route.fulfill({
			json: {
				items: [
					{
						externalId: '1000080',
						name: '2027 Gdansk Regional',
						url: link,
						startsAt: '2026-10-31T12:00:00.000Z',
						tournamentId: null,
					},
				],
				page: 1,
				pageSize: 10,
				hasMore: false,
			},
		})
	);
	await signUp(page, 'pokedata');
	await page.goto('/tours');

	const list = page.locator('section').filter({ hasText: 'on pokedata' });
	await expect(list.getByText('Search to see tournaments')).toBeVisible();
	await list.getByPlaceholder('City or event').fill('gdansk');
	await expect(list.getByRole('link', { name: '2027 Gdansk Regional' })).toBeVisible();

	await list.getByRole('button', { name: 'Import' }).click();
	await expect(page.getByLabel('Tournament', { exact: true })).toHaveValue(link);
	await expect(page.getByPlaceholder('Your full name, as on RK9')).toBeVisible();
});
