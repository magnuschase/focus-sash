import { expect, type Page } from '@playwright/test';
import { PASSWORD } from './PASSWORD';
import { uniqueEmail } from './uniqueEmail';

/**
 * Signs a new user up through the API, as the page's browser: the session cookie lands in the
 * page's context. Returns the user's e-mail.
 */
export const signUp = async (page: Page, label: string) => {
	const email = uniqueEmail(label);
	const response = await page.request.post('/api/auth/sign-up/email', {
		data: { email, password: PASSWORD, name: `E2E ${label}` },
	});
	expect(response.ok()).toBe(true);
	return email;
};
