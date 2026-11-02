export class PasteParseError extends Error {
	constructor(message: string) {
		super(message);
		this.name = 'PasteParseError';
	}
}
