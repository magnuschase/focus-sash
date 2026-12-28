'use client';

import { useSendConfirmationEmail } from '@focus-sash/hooks';
import { Button, Spinner } from '@focus-sash/ui';
import { useEffect, useState } from 'react';

const REST_MS = 60_000;

/** Sends another confirmation link, at most once a minute. */
export const ResendConfirmationButton = ({ email }: { email: string }) => {
	const send = useSendConfirmationEmail();
	const [isResting, setIsResting] = useState(false);

	useEffect(() => {
		if (!isResting) {
			return undefined;
		}
		const timeout = setTimeout(() => setIsResting(false), REST_MS);
		return () => clearTimeout(timeout);
	}, [isResting]);

	return (
		<Button
			type='button'
			size='lg'
			className='w-full'
			disabled={send.isPending || isResting}
			onClick={() => send.mutate(email, { onSuccess: () => setIsResting(true) })}
		>
			{send.isPending && <Spinner />}
			{isResting ? 'Sent. You can try again in a minute' : 'Send a new link'}
		</Button>
	);
};
