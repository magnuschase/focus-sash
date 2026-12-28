import { useContext } from 'react';
import { DemoContext } from './DemoContext';

export const useDemo = () => {
	const demo = useContext(DemoContext);
	if (!demo) {
		throw new Error('useDemo needs a DemoProvider around it');
	}
	return demo;
};
