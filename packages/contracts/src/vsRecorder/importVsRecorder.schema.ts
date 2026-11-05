import { z } from 'zod';
import { VsRecorderExportSchema } from './vsRecorderExport.schema';

/**
 * A VS Recorder team to import: by its share code (fetched from VS Recorder) or as its export
 * JSON, exactly one. Its battle logs may be left out: replays are read from Showdown.
 */
export const ImportVsRecorderSchema = z
	.object({
		/** A share code, e.g. "K7M2QX". */
		code: z
			.string()
			.trim()
			.regex(/^[A-HJ-NP-Z2-9]{6}$/i, 'A share code has 6 letters and digits')
			.optional(),
		export: VsRecorderExportSchema.optional(),
		/** Into one of the user's teams; without one, a new team from the export's pokepaste. */
		teamId: z.uuid().optional(),
		/** A new team's format, when the export's regulation is not one the app has. */
		formatId: z.string().min(1).optional(),
	})
	.refine((input) => Boolean(input.code) !== Boolean(input.export), {
		message: 'Provide either a share code or the export',
		path: ['code'],
	});

export type ImportVsRecorder = z.infer<typeof ImportVsRecorderSchema>;
