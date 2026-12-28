import { Button } from '@focus-sash/ui';
import Link from 'next/link';

export const BackToSignInLink = () => (
	<Button asChild variant='link' size='sm' className='mt-6 px-0'>
		<Link href='/login'>&gt; back to sign in</Link>
	</Button>
);
