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

test('imports the opponent team with its Stat Points', async ({ page }) => {
	await signUp(page, 'calc-opponent');
	await page.goto('/calc');

	await page.getByRole('button', { name: 'Import opponent team' }).click();
	await page
		.getByLabel('Their team: a pokepast.es link or the export text')
		.fill(
			[
				'Garchomp @ Leftovers',
				'Ability: Rough Skin',
				'EVs: 32 HP / 2 Atk / 32 Spe',
				'Jolly Nature',
				'- Earthquake',
				'',
				'Gholdengo',
				'Ability: Good as Gold',
				'- Make It Rain',
			].join('\n')
		);
	await page.getByRole('button', { name: 'Fill the opponent team' }).click();

	const secondSet = page.getByRole('combobox', { name: 'Pokémon 2 set' });
	await expect(secondSet).toContainText('Garchomp (opponent)');
	await expect(page.getByRole('spinbutton', { name: 'HP Stat Points' }).nth(1)).toHaveValue('32');
	await page.getByRole('button', { name: 'Load Gholdengo' }).click();
	await expect(secondSet).toContainText('Gholdengo (opponent)');
});

test('saves and deletes the slots of the second Pokémon only, and keeps them', async ({ page }) => {
	await signUp(page, 'calc-slots');
	await page.goto('/calc');

	const slots = page.getByRole('group', { name: 'Opponent team' });
	const saved = slots.getByRole('button', { name: /^Load / });
	await page.getByRole('button', { name: 'Save to slot' }).click();
	await expect(saved).toHaveCount(1);

	await page.getByRole('combobox', { name: 'Pokémon 2 set' }).click();
	await page.getByPlaceholder('Search a Pokémon or set…').fill('Garchomp (Blank');
	await page.getByRole('option', { name: 'Garchomp (Blank Set)' }).click();
	await page.getByRole('button', { name: 'Save to slot' }).click();
	await expect(saved).toHaveCount(2);

	await page.reload();
	await expect(saved).toHaveCount(2);
	await expect(page.getByRole('button', { name: 'Save to slot' })).toHaveCount(1);

	await page.getByRole('button', { name: 'Delete Garchomp' }).click();
	await expect(saved).toHaveCount(1);
});

[1280, 1024, 390].forEach((width) => {
	test(`keeps every move on one row at ${width}px`, async ({ page }) => {
		await page.setViewportSize({ width, height: 800 });
		await signUp(page, `calc-row-${width}`);
		await page.goto('/calc');

		const row = page.getByRole('group', { name: 'Move 1', exact: true }).first();

		expect((await row.boundingBox())?.height).toBeLessThanOrEqual(40);
		expect(
			await row.evaluate(
				(element: { scrollWidth: number; clientWidth: number }) =>
					element.scrollWidth <= element.clientWidth
			)
		).toBe(true);
	});
});

test('changes the category of a move from its icon', async ({ page }) => {
	await signUp(page, 'calc-category');
	await page.goto('/calc');

	const category = page
		.getByRole('group', { name: 'Move 1', exact: true })
		.first()
		.getByRole('button', { name: /category/ });
	const before = await category.getAttribute('aria-label');
	await category.click();

	await expect(category).not.toHaveAttribute('aria-label', before ?? '');
});
