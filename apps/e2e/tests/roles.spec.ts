import { expect } from '@playwright/test';
import { signUp } from './support/signUp';
import { test } from './support/test';

test('keeps the admin panel and the admin API to admins', async ({ page }) => {
	await signUp(page, 'user');

	await page.goto('/admin');
	await expect(page.getByText('Admins only')).toBeVisible();
	await expect(page.getByRole('table')).toHaveCount(0);

	const users = await page.request.get('/api/v1/admin/users');
	expect(users.status()).toBe(403);
});
