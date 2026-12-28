import { inject } from 'vitest';

// Runs in each test worker before the test files are imported. ConfigModule.forRoot() reads the
// environment as soon as app.module is loaded, and real env vars win over the developer's .env file.
process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'silent';
process.env.DATABASE_URL = inject('databaseUrl');
process.env.DB_MIGRATE_ON_BOOT = 'true';
// The Testcontainers broker; most files swap the messaging module for an in-memory fake anyway.
process.env.RABBITMQ_URL = inject('rabbitmqUrl');
// Tests seed species themselves; a background sync would race with that and reach the network.
process.env.DEX_SYNC_ON_BOOT = 'false';
process.env.BETTER_AUTH_SECRET = 'test-secret-test-secret-test-secret-123';
process.env.BETTER_AUTH_URL = 'http://localhost:3000';
process.env.WEB_ORIGIN = 'http://localhost:3000';
// Discord is on only for the file that sets it up, whatever the developer's .env says.
process.env.DISCORD_CLIENT_ID = '';
process.env.DISCORD_CLIENT_SECRET = '';
// E-mail is kept in memory (fakeMailer); should a test miss that, it must not reach a real server.
process.env.SMTP_HOST = '';
process.env.SMTP_PORT = '';
process.env.SMTP_USER = '';
process.env.SMTP_PASSWORD = '';
process.env.MAIL_FROM = '';
