import { toast } from 'sonner';
import { getErrorMessage } from './getErrorMessage';
import { isSessionRejected } from './isSessionRejected';

/** Default `onError` for mutations: show the API error as a toast. */
export const notifyError = (error: unknown) => {
	// A rejected session is handled globally (sign-out + redirect to /login), so no toast.
	if (isSessionRejected(error)) {
		return;
	}
	if (typeof navigator !== 'undefined' && !navigator.onLine) {
		toast.error("You're offline, so this was not saved. Try again once you're back online.");
		return;
	}
	toast.error(getErrorMessage(error));
};
