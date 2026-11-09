import { expect } from '@playwright/test';
import { signUp } from './support/signUp';
import { test } from './support/test';

test('shows the legal pages to a visitor without an account', async ({ page }) => {
	await page.goto('/login');
	const siteLinks = page.getByRole('navigation', { name: 'About this site' });

	await siteLinks.getByRole('link', { name: 'Privacy Policy' }).click();
	await expect(page).toHaveURL(/\/privacy$/);
	await expect(page.getByRole('heading', { name: 'Privacy Policy', level: 1 })).toBeVisible();

	await siteLinks.getByRole('link', { name: 'Terms and Conditions' }).click();
	await expect(page).toHaveURL(/\/terms$/);
	await expect(page.getByRole('heading', { name: 'Terms and Conditions', level: 1 })).toBeVisible();
});

test('explains the app to a visitor without an account', async ({ page }) => {
	await page.goto('/login');

	await page
		.getByRole('navigation', { name: 'About this site' })
		.getByRole('link', { name: 'About' })
		.click();

	await expect(page).toHaveURL(/\/about$/);
	await expect(page.getByRole('heading', { name: 'About Focus Sash', level: 1 })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Get started', level: 2 })).toBeVisible();
});

test('leaves someone signed in on the legal pages', async ({ page }) => {
	await signUp(page, 'legal');

	await page.goto('/privacy');

	await expect(page).toHaveURL(/\/privacy$/);
	await expect(page.getByRole('heading', { name: 'Privacy Policy', level: 1 })).toBeVisible();
});
