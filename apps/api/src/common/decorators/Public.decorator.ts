import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/** Skips the global AuthGuard. Everything else requires a session. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
