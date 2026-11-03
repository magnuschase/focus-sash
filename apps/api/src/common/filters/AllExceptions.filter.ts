import { Catch, type ArgumentsHost, type ExceptionFilter } from '@nestjs/common';
import { InjectPinoLogger, PinoLogger } from 'nestjs-pino';
import type { Response } from 'express';
import type { IAppRequest } from '../AppRequest.interface';
import { toErrorResponse } from '../errors/toErrorResponse';

/** The single place that writes error responses: `{ error: { code, message, details?, requestId } }`. */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
	constructor(@InjectPinoLogger('AllExceptionsFilter') private readonly logger: PinoLogger) {}

	catch(exception: unknown, host: ArgumentsHost) {
		if (host.getType() !== 'http') {
			// A RabbitMQ handler failed: there is no response to write. The message is acknowledged, so
			// a broken message cannot loop through redeliveries.
			this.logger.error({ err: exception }, 'Unhandled error in a message handler');
			return;
		}
		const http = host.switchToHttp();
		const request = http.getRequest<IAppRequest>();
		const response = http.getResponse<Response>();
		const { status, body } = toErrorResponse(exception, request.id);

		if (status >= 500) {
			// The stack trace goes to the logs only, never to the client.
			this.logger.error({ err: exception, requestId: request.id }, 'Unhandled error');
		}

		response.status(status).json(body);
	}
}
