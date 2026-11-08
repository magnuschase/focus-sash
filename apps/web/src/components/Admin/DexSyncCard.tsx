'use client';

import { USER_ROLE } from '@focus-sash/contracts';
import { useMe, useSyncDex } from '@focus-sash/hooks';
import {
	Button,
	Card,
	CardDescription,
	CardHeader,
	CardTitle,
	Spinner,
	toast,
} from '@focus-sash/ui';
import { RefreshCw } from 'lucide-react';

export const DexSyncCard = () => {
	const { data: me } = useMe();
	const syncDex = useSyncDex();

	const handleSync = async () => {
		try {
			const result = await syncDex.mutateAsync();
			toast.success(
				`Synced ${result.species} species and forms, ${result.items} items, ${result.moves} moves`
			);
		} catch {
			// The mutation's hook shows the error.
		}
	};

	if (me?.role !== USER_ROLE.Admin) {
		return null;
	}

	return (
		<Card>
			<CardHeader className='justify-between'>
				<span className='flex flex-col gap-1'>
					<CardTitle>dex</CardTitle>
					<CardDescription>
						Re-imports every species and form (including megas), held item and move from Pokémon
						Showdown. An empty dex fills itself when the API starts and the worker syncs weekly; run
						it by hand right after a new release.
					</CardDescription>
				</span>
				<Button variant='primary' onClick={handleSync} disabled={syncDex.isPending}>
					{syncDex.isPending ? <Spinner className='text-white' /> : <RefreshCw aria-hidden />}
					Sync from Showdown
				</Button>
			</CardHeader>
		</Card>
	);
};
