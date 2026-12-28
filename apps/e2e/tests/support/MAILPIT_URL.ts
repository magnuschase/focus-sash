/** The mail catcher of docker-compose.yml, which gets every e-mail the app sends locally. */
export const MAILPIT_URL = process.env.E2E_MAILPIT_URL ?? 'http://localhost:8025';
