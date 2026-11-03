/** Injected instead of calling `new Date()`, so time-dependent logic is testable. */
export interface IClock {
	now(): Date;
}
