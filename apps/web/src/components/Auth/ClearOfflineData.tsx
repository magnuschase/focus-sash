'use client';

import { useEffect } from 'react';
import { clearOfflineData } from '@/lib/offline/clearOfflineData';

/**
 * On the login page nobody is signed in: whatever a previous user left for offline use on this
 * device is deleted, should signing out have missed it (e.g. a cookie that simply ran out).
 */
export const ClearOfflineData = () => {
	useEffect(() => {
		clearOfflineData().catch(() => undefined);
	}, []);
	return null;
};
