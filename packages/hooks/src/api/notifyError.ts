import { toast } from 'sonner';
import { getErrorMessage } from './getErrorMessage';

/** Default `onError` for mutations: show the API error as a toast. */
export const notifyError = (error: unknown) => {
	toast.error(getErrorMessage(error));
};
