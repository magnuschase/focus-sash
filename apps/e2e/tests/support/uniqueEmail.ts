/** An e-mail no other test or run has used, so each test signs up a user of its own. */
export const uniqueEmail = (label: string) =>
	`e2e-${label}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
