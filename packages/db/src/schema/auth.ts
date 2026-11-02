import { boolean, index, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

// Tables required by Better Auth (core schema + admin plugin fields). The keys of `authSchema`
// must match Better Auth's model names: user, session, account, verification.

const timestamps = {
	createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
	updatedAt: timestamp({ withTimezone: true })
		.notNull()
		.defaultNow()
		.$onUpdate(() => new Date()),
};

export const user = pgTable('users', {
	id: text().primaryKey(),
	name: text().notNull(),
	email: text().notNull().unique(),
	emailVerified: boolean().notNull().default(false),
	image: text(),
	role: text().notNull().default('user'),
	banned: boolean().notNull().default(false),
	banReason: text(),
	banExpires: timestamp({ withTimezone: true }),
	...timestamps,
});

export const session = pgTable(
	'sessions',
	{
		id: text().primaryKey(),
		expiresAt: timestamp({ withTimezone: true }).notNull(),
		token: text().notNull().unique(),
		ipAddress: text(),
		userAgent: text(),
		userId: text()
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		impersonatedBy: text(),
		...timestamps,
	},
	(table) => [index().on(table.userId)]
);

export const account = pgTable(
	'accounts',
	{
		id: text().primaryKey(),
		accountId: text().notNull(),
		providerId: text().notNull(),
		userId: text()
			.notNull()
			.references(() => user.id, { onDelete: 'cascade' }),
		accessToken: text(),
		refreshToken: text(),
		idToken: text(),
		accessTokenExpiresAt: timestamp({ withTimezone: true }),
		refreshTokenExpiresAt: timestamp({ withTimezone: true }),
		scope: text(),
		password: text(),
		...timestamps,
	},
	(table) => [index().on(table.userId)]
);

export const verification = pgTable(
	'verifications',
	{
		id: text().primaryKey(),
		identifier: text().notNull(),
		value: text().notNull(),
		expiresAt: timestamp({ withTimezone: true }).notNull(),
		...timestamps,
	},
	(table) => [index().on(table.identifier)]
);

export const authSchema = { user, session, account, verification };
