/** Injected instead of calling `new Date()` in business logic, so rules depending on time are testable. */
export interface IClock {
	now(): Date;
}
