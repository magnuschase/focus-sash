import { toast } from '@focus-sash/ui';

/** Copies text and says so in a toast, `what` naming it ("the team"); or says the browser refused. */
export const copyToClipboard = async (text: string, what: string) => {
	try {
		await navigator.clipboard.writeText(text);
		toast.success(`Copied ${what}`);
	} catch {
		toast.error(`The browser would not copy ${what}`);
	}
};
