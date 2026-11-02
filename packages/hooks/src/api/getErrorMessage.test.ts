import { describe, expect, it } from 'vitest';
import { ApiRequestError } from './ApiRequestError';
import { getErrorMessage } from './getErrorMessage';

describe('getErrorMessage', () => {
	it('lists validation errors one field per line', () => {
		const error = new ApiRequestError(400, 'VALIDATION_ERROR', 'Validation failed', 'req-1', [
			{ location: 'body', field: 'formatId', message: 'Unknown format' },
			{ location: 'body', field: 'pasteUrl', message: 'Not a pokepast.es link' },
		]);

		expect(getErrorMessage(error)).toBe(
			'formatId: Unknown format\npasteUrl: Not a pokepast.es link'
		);
	});

	it('uses the message of domain errors even when they carry details', () => {
		const error = new ApiRequestError(400, 'UNKNOWN_SPECIES', 'Unknown species: Fakemon', 'req-2', [
			{ location: 'body', field: 'members.1', message: 'Unknown species "Fakemon"' },
		]);

		expect(getErrorMessage(error)).toBe('Unknown species: Fakemon');
	});
});
