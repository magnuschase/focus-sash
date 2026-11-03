import { Module } from '@nestjs/common';
import { PasrsController } from './pasrs.controller';
import { PasrsRepository } from './pasrs.repository';
import { PasrsService } from './pasrs.service';
import { PASRS_REPOSITORY } from './pasrs.tokens';

@Module({
	controllers: [PasrsController],
	providers: [PasrsService, { provide: PASRS_REPOSITORY, useClass: PasrsRepository }],
})
export class PasrsModule {}
