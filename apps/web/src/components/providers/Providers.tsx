'use client';

import { createQueryClient } from '@focus-sash/hooks';
import { Toaster } from '@focus-sash/ui';
import { QueryClientProvider } from '@tanstack/react-query';
import { useState, type ReactNode } from 'react';
import { handleSessionExpired } from '@/lib/sessionExpiry';

export const Providers = ({ children }: { children: ReactNode }) => {
	const [queryClient] = useState(() => createQueryClient({ onUnauthorized: handleSessionExpired }));
	return (
		<QueryClientProvider client={queryClient}>
			{children}
			<Toaster />
		</QueryClientProvider>
	);
};
