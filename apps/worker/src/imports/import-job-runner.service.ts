import { Injectable } from '@nestjs/common';
import { IMPORT_JOB_KIND } from '@focus-sash/contracts';
import type { ImportJobRecord } from './imports.repository';
import { LimitlessImportService } from './limitless-import.service';
import { ShowdownImportService } from './showdown-import.service';

/** Runs a claimed import job with the service for its kind. */
@Injectable()
export class ImportJobRunner {
	constructor(
		private readonly showdownImport: ShowdownImportService,
		private readonly limitlessImport: LimitlessImportService
	) {}

	run(job: ImportJobRecord) {
		return job.kind === IMPORT_JOB_KIND.LimitlessTournament
			? this.limitlessImport.run(job)
			: this.showdownImport.run(job);
	}
}
