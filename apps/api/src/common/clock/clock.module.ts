import { Global, Module } from '@nestjs/common';
import { clockProvider } from './clock.provider';

@Global()
@Module({
	providers: [clockProvider],
	exports: [clockProvider],
})
export class ClockModule {}
