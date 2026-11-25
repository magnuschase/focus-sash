import { z } from 'zod';

/** The paste a team was uploaded as. */
export const PokepasteUploadSchema = z.object({
	/** https://pokepast.es/<id> */
	url: z.url(),
});

export type PokepasteUpload = z.infer<typeof PokepasteUploadSchema>;
