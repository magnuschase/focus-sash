'use client';

import { USER_ROLE, type AdminUser } from '@focus-sash/contracts';
import { useChangeUserRole } from '@focus-sash/hooks';
import { Button, StatusPill } from '@focus-sash/ui';
import { createColumnHelper, type ColumnDef } from '@tanstack/react-table';
import { useMemo } from 'react';
import { AccountStatusButton } from './AccountStatusButton';

const columnHelper = createColumnHelper<AdminUser>();

export const useAdminUserColumns = () => {
	const changeRole = useChangeUserRole();

	return useMemo(
		() =>
			[
				columnHelper.accessor('name', { header: 'Name' }),
				columnHelper.accessor('email', { header: 'E-mail' }),
				columnHelper.accessor('role', {
					header: 'Role',
					cell: ({ getValue }) => (
						<StatusPill tone={getValue() === USER_ROLE.Admin ? 'accent' : 'muted'}>
							{getValue()}
						</StatusPill>
					),
				}),
				columnHelper.accessor('banned', {
					header: 'Status',
					cell: ({ getValue }) => (
						<StatusPill tone={getValue() ? 'danger' : 'success'}>
							{getValue() ? 'deactivated' : 'active'}
						</StatusPill>
					),
				}),
				columnHelper.accessor('createdAt', {
					header: 'Joined',
					cell: ({ getValue }) => new Date(getValue()).toLocaleDateString(),
				}),
				columnHelper.display({
					id: 'actions',
					header: '',
					cell: ({ row }) => {
						const isAdmin = row.original.role === USER_ROLE.Admin;
						return (
							<div className='flex justify-end gap-2'>
								{(isAdmin || !row.original.banned) && (
									<Button
										size='sm'
										variant={isAdmin ? 'ghost' : 'secondary'}
										disabled={changeRole.isPending}
										onClick={() =>
											changeRole.mutate({
												userId: row.original.id,
												role: isAdmin ? USER_ROLE.User : USER_ROLE.Admin,
											})
										}
									>
										{isAdmin ? 'Make user' : 'Make admin'}
									</Button>
								)}
								<AccountStatusButton user={row.original} />
							</div>
						);
					},
				}),
			] as ColumnDef<AdminUser, unknown>[],
		[changeRole]
	);
};
