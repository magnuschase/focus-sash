import { getSessionCookie } from 'better-auth/cookies';
import { NextResponse, type NextRequest } from 'next/server';
import { SESSION_EXPIRED_PARAM } from '@/lib/sessionExpiredParam';

const PUBLIC_PATHS = ['/login'];
/** For anyone, signed in or not; the links in e-mails can be opened in a browser that is signed in. */
const OPEN_PATHS = [
	'/about',
	'/privacy',
	'/terms',
	'/confirm-email',
	'/forgot-password',
	'/reset-password',
];

/**
 * Cheap, optimistic check (cookie presence only). The API validates the session on every request,
 * so a forged cookie gets a 401 there; this only avoids rendering protected pages to anonymous users.
 */
export const proxy = (request: NextRequest) => {
	if (OPEN_PATHS.includes(request.nextUrl.pathname)) {
		return NextResponse.next();
	}
	const hasSession = Boolean(getSessionCookie(request));
	const isPublic = PUBLIC_PATHS.includes(request.nextUrl.pathname);

	if (!hasSession && !isPublic) {
		const loginUrl = new URL('/login', request.url);
		loginUrl.searchParams.set('next', request.nextUrl.pathname);
		return NextResponse.redirect(loginUrl);
	}
	// After the API rejected the session the client lands on /login?expired=1; a stale cookie may still
	// be present, so bouncing that request back to / would loop.
	const isSessionExpired = request.nextUrl.searchParams.has(SESSION_EXPIRED_PARAM);
	if (hasSession && isPublic && !isSessionExpired) {
		return NextResponse.redirect(new URL('/', request.url));
	}
	return NextResponse.next();
};

export const config = {
	// Everything except the API rewrite, Next internals and static files, and what installs the app
	// and keeps it offline (which the browser asks for without the session).
	matcher: [
		'/((?!api|_next/static|_next/image|favicon.ico|manifest.webmanifest|sw.js|offline.html|.*\\.(?:png|svg|ico)$).*)',
	],
};
