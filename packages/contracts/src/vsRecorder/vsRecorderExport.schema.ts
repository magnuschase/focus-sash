import { z } from 'zod';
import { MAX_REPLAY_LINKS_PER_REQUEST } from '../imports/importShowdownReplays.schema';

/** Far above what a team holds: they only keep one export from being endless. */
const MAX_PLANS = 500;
const MAX_PER_ITEM = 100;

/** A text VS Recorder may leave out or write as null. */
const optionalText = z
	.string()
	.nullish()
	.transform((value) => value ?? null);
const list = <TItem extends z.ZodType>(item: TItem, max: number) =>
	z
		.array(item)
		.max(max)
		.nullish()
		.transform((value) => value ?? []);

/**
 * A team in VS Recorder's export format (version 1.0): the team and its pokepaste, its replays
 * with their battle logs, the Bo3 sets they form, and the opposing teams planned for (each a
 * pokepaste with lead and back compositions). Dates are UTC without an offset.
 */
export const VsRecorderExportSchema = z.object({
	version: z.string(),
	exportedAt: optionalText,
	options: z.record(z.string(), z.boolean()).nullish(),
	team: z.object({
		name: z.string().trim().min(1).max(100),
		pokepaste: optionalText,
		/** e.g. "VGC 2026 Regulation M-C". */
		regulation: optionalText,
		showdownUsernames: list(z.string(), MAX_PER_ITEM),
		teamMembers: list(
			z.object({
				pokemonName: z.string(),
				slot: z.number().int().nullish(),
				notes: optionalText,
				calcs: list(z.string(), MAX_PER_ITEM),
			}),
			MAX_PER_ITEM
		),
	}),
	replays: list(
		z.object({
			url: z.string(),
			battleLog: optionalText,
			opponent: optionalText,
			/** "win" or "loss". */
			result: optionalText,
			gameNumber: z.number().int().nullish(),
			date: optionalText,
			notes: optionalText,
		}),
		MAX_REPLAY_LINKS_PER_REQUEST
	),
	matches: list(
		z.object({
			opponent: optionalText,
			notes: optionalText,
			tags: list(z.string(), MAX_PER_ITEM),
			replayUrls: list(z.string(), MAX_PER_ITEM),
		}),
		MAX_REPLAY_LINKS_PER_REQUEST
	),
	opponentPlans: list(
		z.object({
			pokepaste: optionalText,
			notes: optionalText,
			compositions: list(
				z.object({
					lead1: optionalText,
					lead2: optionalText,
					back1: optionalText,
					back2: optionalText,
					notes: optionalText,
				}),
				MAX_PER_ITEM
			),
		}),
		MAX_PLANS
	),
});

/** A VS Recorder export as read. */
export type VsRecorderExport = z.infer<typeof VsRecorderExportSchema>;
/** A VS Recorder export as written: every list and text present. */
export type VsRecorderExportInput = z.input<typeof VsRecorderExportSchema>;
