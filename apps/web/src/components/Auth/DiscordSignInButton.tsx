'use client';

import { useAuthProviders, useSignInWithDiscord } from '@focus-sash/hooks';
import { Button, Spinner } from '@focus-sash/ui';

/** Shown when the API has Discord set up; a failure comes back to this page with an `error`. */
export const DiscordSignInButton = ({ next }: { next: string }) => {
	const { data: providers } = useAuthProviders();
	const signIn = useSignInWithDiscord();

	if (!providers?.discord) {
		return null;
	}

	return (
		<Button
			type='button'
			size='lg'
			disabled={signIn.isPending}
			onClick={() =>
				signIn.mutate({
					callbackURL: next,
					errorCallbackURL: `/login?next=${encodeURIComponent(next)}`,
				})
			}
		>
			{signIn.isPending && <Spinner />}
			Continue with Discord
		</Button>
	);
};
