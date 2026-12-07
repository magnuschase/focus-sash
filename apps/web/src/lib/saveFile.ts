/** Long enough for a phone to take the file over; it is still in memory until then. */
const KEEP_MS = 60_000;

/** Saves a file in the browser's downloads. */
export const saveFile = (name: string, content: Blob) => {
	const url = URL.createObjectURL(content);
	const link = document.createElement('a');
	link.href = url;
	link.download = name;
	link.click();
	setTimeout(() => URL.revokeObjectURL(url), KEEP_MS);
};
