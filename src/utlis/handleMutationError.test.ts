import { beforeEach, describe, expect, it, vi } from 'vitest'
import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'
import { toast } from 'sonner'
import { handleMutationError } from './handleMutationError'

// toast is the only side effect: capture it instead of rendering anything
vi.mock('sonner', ()=>({ toast : { error : vi.fn() } }));

const apiError = (status?:number, data?:unknown) => {
    const config = { headers : new AxiosHeaders() };
    const response = status === undefined ? undefined : {
        status, statusText : '', data, headers : {}, config,
    } as AxiosResponse;
    return new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, {}, response);
}

const toastMessage = () => vi.mocked(toast.error).mock.calls.at(-1)?.[0];

beforeEach(()=>{
    vi.mocked(toast.error).mockClear();
});

// getDetailMessage is private: it's tested through the 403 branch, its only caller
describe('403: the detail message (getDetailMessage)', ()=>{
    it('shows a string detail', ()=>{
        handleMutationError(apiError(403, { detail : 'Only admins can publish content.' }));
        expect(toastMessage()).toBe('Only admins can publish content.');
    });

    it('joins a list detail', ()=>{
        handleMutationError(apiError(403, { detail : ['First reason.', 'Second reason.'] }));
        expect(toastMessage()).toBe('First reason., Second reason.');
    });

    it.each([
        ['no detail', {}],
        ['an empty list', { detail : [] }],
        ['a detail that is not text', { detail : { reason : 'x' } }],
        ['no body', undefined],
        ['a text body', 'Forbidden'],
    ])('falls back to a generic message with %s', (_label, data)=>{
        handleMutationError(apiError(403, data));
        expect(toastMessage()).toBe("You don't have permission to perform this action.");
    });
});

describe('400: validation and business-rule errors', ()=>{
    it('sends field errors to the form and shows a general toast', ()=>{
        const setFieldErrors = vi.fn();
        handleMutationError(apiError(400, { name : ['Required.'], slug : ['Taken.', 'Too long.'] }), { setFieldErrors });

        expect(setFieldErrors).toHaveBeenCalledWith({ name : 'Required.', slug : 'Taken., Too long.' });
        expect(toastMessage()).toBe('Please check the form for validation errors.');
    });

    it('uses detail as the toast when it comes with field errors', ()=>{
        const setFieldErrors = vi.fn();
        handleMutationError(apiError(400, { detail : ['Fix the highlighted fields.'], name : ['Required.'] }), { setFieldErrors });

        expect(setFieldErrors).toHaveBeenCalledWith({ name : 'Required.' });
        expect(toastMessage()).toBe('Fix the highlighted fields.');
    });

    it('shows a general message (detail or non_field_errors) on its own', ()=>{
        handleMutationError(apiError(400, { detail : ['This account is already deactivated.'] }));
        expect(toastMessage()).toBe('This account is already deactivated.');

        handleMutationError(apiError(400, { non_field_errors : ['Passwords do not match.'] }));
        expect(toastMessage()).toBe('Passwords do not match.');
    });

    it('shows the first field error when there is no form to show them in', ()=>{
        handleMutationError(apiError(400, { category : ['Choose an active category.'], title : ['Required.'] }));
        expect(toastMessage()).toBe('Choose an active category.');
    });

    it('has a message for an empty 400', ()=>{
        handleMutationError(apiError(400, {}));
        expect(toastMessage()).toBe('The request could not be processed.');
    });
});

describe('other responses', ()=>{
    it.each([
        [401, 'Your session has expired. Please log in again.'],
        [404, 'This item no longer exists. The list has been refreshed.'],
        [500, 'Server error. Please try again later.'],
        [502, 'Server error. Please try again later.'],
    ])('%i', (status, message)=>{
        handleMutationError(apiError(status, { detail : 'ignored' }));
        expect(toastMessage()).toBe(message);
    });

    it('explains a missing connection', ()=>{
        handleMutationError(apiError());
        expect(toastMessage()).toBe('Unable to connect. Please check your internet connection.');
    });

    it('has a generic message for anything else', ()=>{
        handleMutationError(apiError(418, {}));
        expect(toastMessage()).toBe('Something went wrong. Please try again.');

        handleMutationError(new Error('boom'));
        expect(toastMessage()).toBe('Something went wrong. Please try again.');
    });

    // the backend turns a delete blocked by PROTECT into a 409 with a clear detail
    it("shows the backend's reason for a 409 conflict", ()=>{
        handleMutationError(apiError(409, { detail : "This can't be deleted because it's still used by videos." }));
        expect(toastMessage()).toBe("This can't be deleted because it's still used by videos.");
    });

    it('reads a 409 detail sent as a list', ()=>{
        handleMutationError(apiError(409, { detail : ['Already in this category.'] }));
        expect(toastMessage()).toBe('Already in this category.');
    });

    it('falls back to a generic message for a 409 without a reason', ()=>{
        handleMutationError(apiError(409, {}));
        expect(toastMessage()).toBe('Something went wrong. Please try again.');
    });

    it('shows exactly one toast per error', ()=>{
        handleMutationError(apiError(403, { detail : 'No.' }));
        expect(toast.error).toHaveBeenCalledTimes(1);
    });
});
