import type { OpenAPIObject } from '@nestjs/swagger';
import { describe, expect, it } from 'vitest';
import { withErrorResponses } from './withErrorResponses';

const OK = { description: '' };

const documentOf = (operation: object): OpenAPIObject => ({
	openapi: '3.0.0',
	info: { title: 'Test', version: '1' },
	paths: { '/thing': { get: { responses: { 200: OK }, ...operation } } },
});

const statusesOf = (operation: object) =>
	Object.keys(withErrorResponses(documentOf(operation)).paths['/thing']?.get?.responses ?? {});

describe('withErrorResponses', () => {
	it('gives a public operation without input only the general error', () => {
		expect(statusesOf({})).toEqual(['200', 'default']);
	});

	it('adds 401 to an operation that needs a session', () => {
		expect(statusesOf({ security: [{ cookie: [] }] })).toEqual(['200', '401', 'default']);
	});

	it('adds 400 to an operation that takes a query or a body', () => {
		const query = { parameters: [{ name: 'page', in: 'query' }] };

		expect(statusesOf(query)).toEqual(['200', '400', 'default']);
		expect(statusesOf({ requestBody: { content: {} } })).toEqual(['200', '400', 'default']);
	});

	it('adds 404 to an operation on one resource', () => {
		expect(statusesOf({ parameters: [{ name: 'id', in: 'path' }] })).toEqual([
			'200',
			'400',
			'404',
			'default',
		]);
	});

	it('keeps a response the operation declares itself', () => {
		const declared = { description: 'Declared' };
		const document = withErrorResponses(
			documentOf({ security: [{ cookie: [] }], responses: { 401: declared } })
		);

		expect(document.paths['/thing']?.get?.responses[401]).toBe(declared);
	});
});
