import { z } from 'zod';

/** POST /games/:id/review: mark a game as gone through, or take the mark off. */
export const ReviewGameSchema = z.strictObject({ reviewed: z.boolean() });

/** A game's review mark after the change. */
export const GameReviewSchema = z.object({ reviewedAt: z.iso.datetime().nullable() });

export type ReviewGame = z.infer<typeof ReviewGameSchema>;
export type GameReview = z.infer<typeof GameReviewSchema>;
