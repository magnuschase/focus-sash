/** Where to go after signing in: a path of this app, never `//elsewhere.com`. */
export const toSafeNextPath = (next: string | null) =>
	next && /^\/(?![/\\])/.test(next) ? next : '/';
