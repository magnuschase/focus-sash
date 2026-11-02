import { adminClient } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';

/** Better Auth client; requests go to /api/auth/* on the current origin (rewritten to the API). */
export const authClient = createAuthClient({
	plugins: [adminClient()],
});

export const { useSession } = authClient;
