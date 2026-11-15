'use client';

import { createQueryClient } from '@focus-sash/hooks';
import { Toaster } from '@focus-sash/ui';
import { QueryClientProvider, onlineManager } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { handleSessionExpired } from '@/lib/sessionExpiry';

/** Data the user saw stays a day after no screen uses it, so it can be kept for offline use. */
const GC_TIME_MS = 24 * 60 * 60 * 1000;

export const Providers = ({ children }: { children: ReactNode }) => {
	const [queryClient] = useState(() => {
		// TanStack takes the page as online until the browser says otherwise, which it never does to a
		// page opened offline: queries would be tried and fail instead of waiting with what is kept.
		if (typeof window !== 'undefined') {
			onlineManager.setOnline(navigator.onLine);
		}
		return createQueryClient({ onUnauthorized: handleSessionExpired, gcTime: GC_TIME_MS });
	});
	return (
		<QueryClientProvider client={queryClient}>
			{children}
			<Toaster />
		</QueryClientProvider>
	);
};
