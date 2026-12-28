const MESSAGES = new Map([
	['BANNED_USER', 'This account has been deactivated.'],
	['account_not_linked', 'An account with this e-mail already exists. Sign in with your password.'],
	['email_not_found', 'Discord did not share an e-mail address for this account.'],
	[
		'email_not_verified',
		'Discord has not verified your e-mail address. Verify it there, or sign up with a password.',
	],
	['access_denied', 'Discord sign-in was cancelled.'],
]);

/**
 * What to say for the `error` code a failed Discord sign-in comes back with; the text in the URL is
 * not shown, since anyone can write a link with their own.
 */
export const discordSignInError = (code: string | null) =>
	code === null ? null : (MESSAGES.get(code) ?? 'Could not sign in with Discord. Try again.');
