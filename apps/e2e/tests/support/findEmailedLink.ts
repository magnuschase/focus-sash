import { expect, type Page } from '@playwright/test';
import { MAILPIT_URL } from './MAILPIT_URL';

interface IMailpitSearch {
	messages: { ID: string }[];
}

/** Waits for an e-mail with that subject and returns the link in it. */
export const findEmailedLink = async (page: Page, email: string, subject: string) => {
	const query = encodeURIComponent(`to:"${email}" subject:"${subject}"`);
	let id: string | undefined;
	await expect(async () => {
		const found = await page.request.get(`${MAILPIT_URL}/api/v1/search?query=${query}`);
		id = ((await found.json()) as IMailpitSearch).messages[0]?.ID;
		expect(id).toBeTruthy();
	}).toPass({ timeout: 15_000 });
	const message = await page.request.get(`${MAILPIT_URL}/api/v1/message/${id}`);
	const link = /https?:\/\/\S+/.exec(((await message.json()) as { Text: string }).Text);
	expect(link).not.toBeNull();
	return link?.[0] ?? '';
};
