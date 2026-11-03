import type { Provider } from '@nestjs/common';
import type { IClock } from './Clock.interface';

export const CLOCK = Symbol('CLOCK');

export const systemClock: IClock = {
	now: () => new Date(),
};

export const clockProvider: Provider = { provide: CLOCK, useValue: systemClock };
