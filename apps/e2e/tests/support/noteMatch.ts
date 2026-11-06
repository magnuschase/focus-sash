import { expect, type Page } from '@playwright/test';

/** Notes a won Bo1 against `six` (species ids) through the API. Returns the match's id. */
export const noteMatch = async (
	page: Page,
	teamId: string,
	opponentName: string,
	six: string[]
) => {
	const response = await page.request.post('/api/v1/matches', {
		data: {
			teamId,
			opponentName,
			bestOf: 1,
			playedAt: new Date().toISOString(),
			opponentTeam: six.map((speciesId) => ({ speciesId })),
			games: [{ result: 'WIN', picks: [], opponentPicks: [] }],
		},
	});
	expect(response.ok()).toBe(true);
	return ((await response.json()) as { id: string }).id;
};
