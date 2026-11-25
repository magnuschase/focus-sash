/** A new paste for pokepast.es, the fields of its form. */
export interface IPokepasteUpload {
	/** The team in Showdown's export format. */
	paste: string;
	title?: string;
	author?: string;
	notes?: string;
}
