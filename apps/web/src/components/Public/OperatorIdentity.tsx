import { OPERATOR } from '@/lib/operator';

export const OperatorIdentity = () => (
	<>
		{OPERATOR.name}, operating as {OPERATOR.business} (NIP {OPERATOR.nip}, {OPERATOR.address})
	</>
);
