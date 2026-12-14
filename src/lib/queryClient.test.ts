import { afterEach, describe, expect, it, vi } from 'vitest'
import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'
import { createQueryClient, isStaleDataError } from './queryClient'

const apiError = (status?:number) => {
    const config = { headers : new AxiosHeaders() };
    const response = status === undefined ? undefined : {
        status, statusText : '', data : {}, headers : {}, config,
    } as AxiosResponse;
    return new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, {}, response);
}

// Runs a mutation through the client's MutationCache, as useMutation would.
const failMutation = async (error:unknown) => {
    const client = createQueryClient();
    const invalidate = vi.spyOn(client, 'invalidateQueries').mockResolvedValue();
    const onError = vi.fn();

    const mutation = client.getMutationCache().build(client, {
        mutationFn : () => Promise.reject(error),
        onError,
    });
    await expect(mutation.execute(undefined)).rejects.toBe(error);

    client.clear();
    return { invalidate, onError };
}

afterEach(()=>{
    vi.restoreAllMocks();
});

describe('QueryClient: refresh after a mutation hits stale data', ()=>{
    it('invalidates every query when a mutation fails with a 404', async ()=>{
        const { invalidate } = await failMutation(apiError(404));
        expect(invalidate).toHaveBeenCalledTimes(1);
        expect(invalidate).toHaveBeenCalledWith();
    });

    it('invalidates every query when a mutation fails with a 409', async ()=>{
        const { invalidate } = await failMutation(apiError(409));
        expect(invalidate).toHaveBeenCalledTimes(1);
    });

    it('does not invalidate when a mutation fails with a 500', async ()=>{
        const { invalidate } = await failMutation(apiError(500));
        expect(invalidate).not.toHaveBeenCalled();
    });

    it.each([400, 401, 403])('does not invalidate on a %i', async (status)=>{
        const { invalidate } = await failMutation(apiError(status));
        expect(invalidate).not.toHaveBeenCalled();
    });

    it('does not invalidate without a response, or for errors not from the API', async ()=>{
        expect((await failMutation(apiError())).invalidate).not.toHaveBeenCalled();
        expect((await failMutation(new Error('boom'))).invalidate).not.toHaveBeenCalled();
    });

    it("still runs the mutation's own onError (the toast)", async ()=>{
        const error = apiError(404);
        const { onError } = await failMutation(error);
        expect(onError).toHaveBeenCalledTimes(1);
        expect(onError.mock.calls[0][0]).toBe(error);
    });

    it('does not invalidate when a mutation succeeds', async ()=>{
        const client = createQueryClient();
        const invalidate = vi.spyOn(client, 'invalidateQueries').mockResolvedValue();
        const mutation = client.getMutationCache().build(client, { mutationFn : () => Promise.resolve('ok') });

        await expect(mutation.execute(undefined)).resolves.toBe('ok');
        expect(invalidate).not.toHaveBeenCalled();
        client.clear();
    });
});

describe('isStaleDataError', ()=>{
    it.each([
        [404, true],
        [409, true],
        [400, false],
        [403, false],
        [410, false],
        [500, false],
    ])('%i -> %s', (status, expected)=>{
        expect(isStaleDataError(apiError(status))).toBe(expected);
    });

    it('is false without a response or for other errors', ()=>{
        expect(isStaleDataError(apiError())).toBe(false);
        expect(isStaleDataError(new Error('boom'))).toBe(false);
        expect(isStaleDataError({ response : { status : 404 } })).toBe(false);
    });
});
