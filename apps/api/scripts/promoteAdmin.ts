import { existsSync } from 'node:fs';
import path from 'node:path';
import { USER_ROLE } from '@focus-sash/contracts';
import { createDatabase, user } from '@focus-sash/db';
import { eq } from 'drizzle-orm';

/** Bootstraps the first admin: `pnpm --filter @focus-sash/api admin:promote you@example.com`. */
const promoteAdmin = async (email: string | undefined) => {
	if (!email) {
		throw new Error('Usage: admin:promote <email>');
	}
	[path.resolve(process.cwd(), '.env'), path.resolve(process.cwd(), '../../.env')]
		.filter((file) => existsSync(file))
		.forEach((file) => process.loadEnvFile(file));
	if (!process.env.DATABASE_URL) {
		throw new Error('DATABASE_URL is not set');
	}

	const { db, pool } = createDatabase(process.env.DATABASE_URL);
	try {
		const [updated] = await db
			.update(user)
			.set({ role: USER_ROLE.Admin })
			.where(eq(user.email, email.toLowerCase()))
			.returning({ email: user.email });
		if (!updated) {
			throw new Error(`No user with e-mail ${email}; sign up first`);
		}
		process.stdout.write(`${updated.email} is now an admin\n`);
	} finally {
		await pool.end();
	}
};

promoteAdmin(process.argv[2]).catch((error: unknown) => {
	process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
	process.exitCode = 1;
});
