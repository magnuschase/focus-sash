'use client';

import { useEffect, useState } from 'react';

const CONFIRM_FOR_MS = 4000;

/** The first click asks to confirm (for a few seconds), the second one runs `onConfirm`. */
export const useConfirmClick = (onConfirm: () => Promise<unknown>) => {
	const [confirming, setConfirming] = useState(false);
	const [pending, setPending] = useState(false);

	useEffect(() => {
		if (!confirming) {
			return undefined;
		}
		const timeout = setTimeout(() => setConfirming(false), CONFIRM_FOR_MS);
		return () => clearTimeout(timeout);
	}, [confirming]);

	const confirm = async () => {
		setPending(true);
		try {
			await onConfirm();
		} catch {
			// The mutation behind it shows the error.
		} finally {
			setPending(false);
			setConfirming(false);
		}
	};

	const click = () => {
		if (confirming) {
			confirm().catch(() => undefined);
		} else {
			setConfirming(true);
		}
	};

	return { confirming, pending, click };
};
