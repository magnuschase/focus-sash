'use client';

import { USER_ROLE } from '@focus-sash/contracts';
import { useMe, useSignOut } from '@focus-sash/hooks';
import {
	Button,
	Card,
	CardHeader,
	CardTitle,
	MonoLabel,
	Spinner,
	StatusPill,
} from '@focus-sash/ui';
import { LogOut, ShieldCheck, Swords, Tags } from 'lucide-react';
import Link from 'next/link';
import { signOutAndLeave } from '@/lib/signOutAndLeave';
import { LoadError } from '../AppShell/LoadError';
import { SiteLinks } from '../Public/SiteLinks';
import { AliasesCard } from './AliasesCard';
import { CursorEffectCard } from './CursorEffectCard';
import { DeleteAccountCard } from './DeleteAccountCard';

export const UserProfile = () => {
	const { data: me, isError } = useMe();
	const signOut = useSignOut();

	const handleSignOut = async () => {
		try {
			await signOutAndLeave(() => signOut.mutateAsync());
		} catch {
			// The mutation's hook shows the error.
		}
	};

	if (!me) {
		return isError ? <LoadError what='your account' /> : <Spinner className='mx-auto size-6' />;
	}

	return (
		<div className='mx-auto flex w-full max-w-3xl flex-col gap-8'>
			<Card>
				<CardHeader className='justify-between'>
					<CardTitle>{me.name}</CardTitle>
					<StatusPill tone={me.role === USER_ROLE.Admin ? 'accent' : 'muted'}>{me.role}</StatusPill>
				</CardHeader>
				<dl className='grid grid-cols-[auto_1fr] gap-x-8 gap-y-3 text-sm'>
					<MonoLabel>E-mail</MonoLabel>
					<dd>{me.email}</dd>
					<MonoLabel>Member since</MonoLabel>
					<dd>{new Date(me.createdAt).toLocaleDateString()}</dd>
				</dl>
				<div className='mt-8 flex flex-wrap gap-3'>
					<Button asChild variant='secondary'>
						<Link href='/teams'>
							<Swords aria-hidden />
							Manage teams
						</Link>
					</Button>
					<Button asChild variant='secondary'>
						<Link href='/archetypes'>
							<Tags aria-hidden />
							Archetypes
						</Link>
					</Button>
					{me.role === USER_ROLE.Admin && (
						<Button asChild variant='secondary'>
							<Link href='/admin'>
								<ShieldCheck aria-hidden />
								Admin panel
							</Link>
						</Button>
					)}
					<Button variant='danger' onClick={handleSignOut} disabled={signOut.isPending}>
						<LogOut aria-hidden />
						Sign out
					</Button>
				</div>
			</Card>
			<AliasesCard />
			<DeleteAccountCard me={me} />
			<CursorEffectCard />
			<SiteLinks />
		</div>
	);
};
