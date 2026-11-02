import path from 'node:path';
import { config } from 'dotenv';
import { defineConfig } from 'drizzle-kit';

// drizzle-kit runs from packages/db and loads this file as CommonJS (no import.meta).
config({ path: path.resolve(process.cwd(), '../../.env'), quiet: true });

export default defineConfig({
	schema: './src/schema/index.ts',
	out: './drizzle',
	dialect: 'postgresql',
	casing: 'snake_case',
	dbCredentials: {
		url: process.env.DATABASE_URL ?? '',
	},
	strict: true,
	verbose: true,
});
