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

	const prompt = page.getByText('Search to see tournaments');
	const result = page.getByRole('link', { name: 'E2E Cup' });
	const search = page.getByPlaceholder('Tournament name');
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
