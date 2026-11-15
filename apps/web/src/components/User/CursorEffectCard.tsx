'use client';

import { Card, CardDescription, CardHeader, CardTitle, SwitchFormField } from '@focus-sash/ui';
import { useCursorEffect } from '@/lib/cursorEffect/useCursorEffect';

/**
 * Whether the background follows the mouse, remembered in this browser. Only where there is a
 * mouse: touch screens never get the effect.
 */
export const CursorEffectCard = () => {
	const { hasMouse, on, setOn } = useCursorEffect();
	if (!hasMouse) {
		return null;
	}
	return (
		<Card>
			<CardHeader>
				<CardTitle>appearance</CardTitle>
			</CardHeader>
			<CardDescription className='mb-5'>Remembered in this browser.</CardDescription>
			<SwitchFormField
				name='cursorEffect'
				label='Cursor effect'
				description='The background lights up and moves with the cursor.'
				value={on}
				onChange={setOn}
				error={null}
			/>
		</Card>
	);
};
