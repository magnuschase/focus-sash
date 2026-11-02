import { NotFoundException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { ConflictError } from './ConflictError';
import { toErrorResponse } from './toErrorResponse';
import { ValidationError } from './ValidationError';

describe('toErrorResponse', () => {
	it('keeps the status, code and details of application errors', () => {
		const details = [{ location: 'body' as const, field: 'role', message: 'Required' }];

		expect(toErrorResponse(new ValidationError(details), 'req-1')).toEqual({
			status: 400,
			body: {
				error: {
					code: 'VALIDATION_ERROR',
					message: 'Validation failed',
					details,
					requestId: 'req-1',
				},
			},
		});
		expect(toErrorResponse(new ConflictError('Taken', 'NAME_TAKEN'), 'req-2').body.error.code).toBe(
			'NAME_TAKEN'
		);
	});

	it('reports unknown routes as ROUTE_NOT_FOUND', () => {
		const response = toErrorResponse(new NotFoundException('Cannot GET /api/v1/nope'), 'req-3');

		expect(response.status).toBe(404);
		expect(response.body.error).toMatchObject({
			code: 'ROUTE_NOT_FOUND',
			message: 'Route GET /api/v1/nope not found',
		});
	});

	it('hides unexpected errors behind a generic 500', () => {
		const response = toErrorResponse(new Error('connection string: postgres://secret'), 'req-4');

		expect(response).toEqual({
			status: 500,
			body: {
				error: { code: 'INTERNAL_ERROR', message: 'Internal server error', requestId: 'req-4' },
			},
		});
	});
});
