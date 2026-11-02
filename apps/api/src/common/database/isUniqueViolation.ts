const UNIQUE_VIOLATION = '23505';

interface IPostgresError {
	code?: string;
	constraint?: string;
	cause?: unknown;
}

const findPostgresError = (error: unknown): IPostgresError | null => {
	let current: unknown = error;
	// Drizzle wraps driver errors (DrizzleQueryError → cause: pg DatabaseError).
	for (let depth = 0; depth < 5 && typeof current === 'object' && current !== null; depth++) {
		const candidate = current as IPostgresError;
		if (typeof candidate.code === 'string') {
			return candidate;
		}
		current = candidate.cause;
	}
	return null;
};

/** True when `error` is a Postgres unique violation (optionally of a specific constraint/index). */
export const isUniqueViolation = (error: unknown, constraint?: string) => {
	const postgresError = findPostgresError(error);
	return (
		postgresError?.code === UNIQUE_VIOLATION &&
		(constraint === undefined || postgresError.constraint === constraint)
	);
};
