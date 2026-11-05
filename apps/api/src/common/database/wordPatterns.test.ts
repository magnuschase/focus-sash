import { describe, expect, it } from 'vitest';
import { wordPatterns } from './wordPatterns';

describe('wordPatterns', () => {
	it('gives a pattern for every word, whatever the spaces around them', () => {
		expect(wordPatterns('  VGC UmbreNews\tR6 ')).toEqual(['%VGC%', '%UmbreNews%', '%R6%']);
		expect(wordPatterns('   ')).toEqual([]);
	});

	it('matches the wildcards of a word literally', () => {
		expect(wordPatterns('100% top_8')).toEqual(['%100\\%%', '%top\\_8%']);
	});
});
