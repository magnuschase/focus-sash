import { Injectable } from '@nestjs/common';
import type { ImportProgressEvent } from '@focus-sash/contracts';
import { filter, Subject } from 'rxjs';

/** In-process fan-out of `import.progress` events to the open progress streams. */
@Injectable()
export class ImportEventsBus {
	private readonly events$ = new Subject<ImportProgressEvent>();

	emit(event: ImportProgressEvent) {
		this.events$.next(event);
	}

	forUser(userId: string) {
		return this.events$.pipe(filter((event) => event.userId === userId));
	}
}
