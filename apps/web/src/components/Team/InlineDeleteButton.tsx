'use client';

import { Button, Spinner, cn } from '@focus-sash/ui';
import { Trash2 } from 'lucide-react';
import { useConfirmClick } from '@/lib/useConfirmClick';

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
	const { confirming, pending, click } = useConfirmClick(onConfirm);

	return (
		<Button
			type='button'
			size='sm'
			variant={confirming ? 'danger' : 'ghost'}
			aria-label={confirming ? confirmLabel : label}
			title={confirming ? undefined : label}
			disabled={pending}
			className={cn(!confirming && 'w-8 px-0', className)}
			onClick={click}
		>
			{pending ? <Spinner /> : <Trash2 aria-hidden />}
			{confirming && confirmLabel}
		</Button>
	);
};
