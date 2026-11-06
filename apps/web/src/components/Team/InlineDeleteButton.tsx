'use client';

import { Button, Spinner, cn } from '@focus-sash/ui';
import { Trash2 } from 'lucide-react';
import { useEffect, useState } from 'react';

const CONFIRM_FOR_MS = 4000;

/**
 * A bin on a card: the first click asks to confirm (for a few seconds), the second one deletes.
 */
export const InlineDeleteButton = ({
	label,
	confirmLabel,
	onConfirm,
	className,
}: {
	/** e.g. "Delete the game against zach_lucius". */
	label: string;
	/** e.g. "Delete game?". */
	confirmLabel: string;
	onConfirm: () => Promise<unknown>;
	className?: string;
}) => {
	const [confirming, setConfirming] = useState(false);
	const [pending, setPending] = useState(false);

	useEffect(() => {
		if (!confirming) {
			return undefined;
		}
		const timeout = setTimeout(() => setConfirming(false), CONFIRM_FOR_MS);
		return () => clearTimeout(timeout);
	}, [confirming]);

	const click = async () => {
		if (!confirming) {
			setConfirming(true);
			return;
		}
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

	return (
		<Button
			type='button'
			size='sm'
			variant={confirming ? 'danger' : 'ghost'}
			aria-label={confirming ? confirmLabel : label}
			title={confirming ? undefined : label}
			disabled={pending}
			className={cn(!confirming && 'w-8 px-0', className)}
			onClick={() => {
				click().catch(() => undefined);
			}}
		>
			{pending ? <Spinner /> : <Trash2 aria-hidden />}
			{confirming && confirmLabel}
		</Button>
	);
};
