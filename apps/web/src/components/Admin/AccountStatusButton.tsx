'use client';

import { USER_ROLE, type AdminUser } from '@focus-sash/contracts';
import { useSetUserActive } from '@focus-sash/hooks';
import { Button } from '@focus-sash/ui';
import { useConfirmClick } from '@/lib/useConfirmClick';

/** Deactivates an account, after a second click since it signs the user out, or brings it back. */
export const AccountStatusButton = ({ user }: { user: AdminUser }) => {
	const setActive = useSetUserActive();
	const deactivate = useConfirmClick(() =>
		setActive.mutateAsync({ userId: user.id, active: false })
	);

	if (user.banned) {
		return (
			<Button
				size='sm'
				variant='secondary'
				disabled={setActive.isPending}
				onClick={() => setActive.mutate({ userId: user.id, active: true })}
			>
				Reactivate
			</Button>
		);
	}
	// An admin has to be made a user first.
	if (user.role === USER_ROLE.Admin) {
		return null;
	}
	return (
		<Button
			size='sm'
			variant={deactivate.confirming ? 'danger' : 'ghost'}
			disabled={deactivate.pending}
			onClick={deactivate.click}
		>
			{deactivate.confirming ? 'Deactivate?' : 'Deactivate'}
		</Button>
	);
};
