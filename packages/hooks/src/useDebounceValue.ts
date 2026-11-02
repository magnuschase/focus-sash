import { useEffect, useState } from 'react';

/** Returns `value` once it has stopped changing for `delay` ms (same API as usehooks-ts' useDebounceValue). */
export const useDebounceValue = <T>(value: T, delay: number): T => {
	const [debouncedValue, setDebouncedValue] = useState(value);

	useEffect(() => {
		const handler = setTimeout(() => {
			setDebouncedValue(value);
		}, delay);

		return () => {
			clearTimeout(handler);
		};
	}, [value, delay]);

	return debouncedValue;
};
