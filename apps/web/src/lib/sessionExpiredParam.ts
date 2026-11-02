/**
 * `/login?expired=1` marks a redirect caused by a rejected session; proxy.ts must not bounce it back
 * while a stale cookie may still exist. Kept free of client-only imports so proxy.ts can use it.
 */
export const SESSION_EXPIRED_PARAM = 'expired';
