import type { Page } from '@playwright/test';

/** The toasts on the page, e.g. a mutation's result or the API's error message. */
export const toasts = (page: Page) => page.getByRole('region', { name: /Notifications/ });
