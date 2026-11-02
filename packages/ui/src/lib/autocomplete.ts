import type { InputHTMLAttributes } from 'react';

/**
 * Value accepted by the `autocomplete` prop on input form fields.
 *
 * `true` (the default) leaves the browser to its own behaviour, `false` opts out entirely, and a
 * string passes an HTML autocomplete token straight through.
 */
export type AutoCompleteProp = boolean | InputHTMLAttributes<HTMLInputElement>['autoComplete'];

export const resolveAutoComplete = (
	autocomplete: AutoCompleteProp
): InputHTMLAttributes<HTMLInputElement>['autoComplete'] => {
	if (autocomplete === false) return 'off';
	if (autocomplete === true || autocomplete === undefined) return undefined;

	return autocomplete;
};
