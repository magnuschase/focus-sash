import { Button } from '@focus-sash/ui';
import { AuthCard } from './AuthCard';
import { ResendConfirmationButton } from './ResendConfirmationButton';

interface ICheckInboxProps {
	email: string;
	/** They just signed up, so a link is on its way; otherwise they tried to sign in unconfirmed. */
	isNew: boolean;
	onBack: () => void;
}

export const CheckInbox = ({ email, isNew, onBack }: ICheckInboxProps) => (
	<AuthCard title={isNew ? 'check your inbox' : 'confirm your e-mail'}>
		<div role='status' className='mb-6 mt-3 flex flex-col gap-3 text-sm leading-relaxed'>
			<p>
				{isNew ? 'We sent a link to ' : 'Before you can sign in, open the link we sent to '}
				<strong className='break-all font-medium'>{email}</strong>
				{isNew && '. Open it to confirm your address, then sign in'}.
			</p>
			<p className='text-muted'>
				The link works for 24 hours. If it does not arrive within a few minutes, look in your spam
				folder before asking for another: an address gets at most 3 an hour.
			</p>
		</div>
		<ResendConfirmationButton email={email} />
		<Button variant='link' size='sm' className='mt-6 px-0' onClick={onBack}>
			&gt; back to sign in
		</Button>
	</AuthCard>
);
