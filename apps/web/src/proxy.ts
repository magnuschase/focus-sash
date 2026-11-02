import { getSessionCookie } from 'better-auth/cookies';
import { NextResponse, type NextRequest } from 'next/server';

const PUBLIC_PATHS = ['/login'];

/**
 * Cheap, optimistic check (cookie presence only). The API validates the session on every request,
 * so a forged cookie gets a 401 there; this only avoids rendering protected pages to anonymous users.
 */
export const proxy = (request: NextRequest) => {
	const hasSession = Boolean(getSessionCookie(request));
	const isPublic = PUBLIC_PATHS.includes(request.nextUrl.pathname);

	if (!hasSession && !isPublic) {
		const loginUrl = new URL('/login', request.url);
		loginUrl.searchParams.set('next', request.nextUrl.pathname);
		return NextResponse.redirect(loginUrl);
	}
	if (hasSession && isPublic) {
		return NextResponse.redirect(new URL('/', request.url));
	}
	return NextResponse.next();
};

export const config = {
	// Everything except the API rewrite, Next internals and static files.
	matcher: ['/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:png|svg|ico)$).*)'],
};
