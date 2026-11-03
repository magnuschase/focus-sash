import type { z } from 'zod';
import { TeamGamesFilterSchema } from './teamGamesFilter.schema';

export const GamesQuerySchema = TeamGamesFilterSchema;

export type GamesQuery = z.infer<typeof GamesQuerySchema>;
