/** Identifies a replay: its id plus the password of a private replay. */
export interface IReplayRef {
	id: string;
	password: string | null;
}
