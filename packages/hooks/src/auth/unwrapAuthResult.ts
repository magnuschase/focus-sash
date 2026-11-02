import { ApiRequestError } from '../api/ApiRequestError';

interface IAuthResult<TData> {
	data: TData | null;
	error: { status: number; message?: string; code?: string } | null;
}

/** Better Auth client methods resolve with `{ data, error }`; mutations want a throw on error. */
export const unwrapAuthResult = <TData>({ data, error }: IAuthResult<TData>): TData => {
	if (error || data === null) {
		throw new ApiRequestError(
			error?.status ?? 500,
			error?.code ?? 'AUTH_ERROR',
			error?.message ?? 'Authentication failed'
		);
	}
	return data;
};
