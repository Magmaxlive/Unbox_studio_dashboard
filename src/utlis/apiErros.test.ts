import { describe, expect, it } from 'vitest'
import { AxiosError, AxiosHeaders, type AxiosResponse } from 'axios'
import { getApiErrorMessage, getDetailMessage, getErrorCode, getFieldErrors } from './apiErros'

// An axios error as the API client would raise it. No status = no response at all.
const apiError = (status?:number, data?:unknown) => {
    const config = { headers : new AxiosHeaders() };
    const response = status === undefined ? undefined : {
        status,
        statusText : '',
        data,
        headers : {},
        config,
    } as AxiosResponse;
    return new AxiosError('Request failed', 'ERR_BAD_REQUEST', config, {}, response);
}

describe('getFieldErrors', ()=>{
    it('takes the first message for each field of a 400', ()=>{
        const error = apiError(400, {
            email : ['Enter a valid email address.', 'Too long.'],
            name : ['This field is required.'],
        });
        expect(getFieldErrors(error)).toEqual({
            email : 'Enter a valid email address.',
            name : 'This field is required.',
        });
    });

    it('accepts a plain string per field', ()=>{
        expect(getFieldErrors(apiError(400, { title : 'Too short.' }))).toEqual({ title : 'Too short.' });
    });

    it('leaves out detail, code and non_field_errors (they are not field errors)', ()=>{
        const error = apiError(400, {
            detail : 'Nope.',
            code : 'invalid',
            non_field_errors : ['Passwords do not match.'],
            password : ['Too common.'],
        });
        expect(getFieldErrors(error)).toEqual({ password : 'Too common.' });
    });

    it('skips values that are not text (nested objects, empty lists)', ()=>{
        const error = apiError(400, {
            thumbnail : { alt_text : ['Required.'] },
            tags : [],
            title : ['Required.'],
        });
        expect(getFieldErrors(error)).toEqual({ title : 'Required.' });
    });

    it.each([401, 403, 404, 409, 500])('ignores a %i', (status)=>{
        expect(getFieldErrors(apiError(status, { email : ['Bad.'] }))).toEqual({});
    });

    it('returns nothing without a usable body', ()=>{
        expect(getFieldErrors(apiError(400, null))).toEqual({});
        expect(getFieldErrors(apiError(400, 'Bad Request'))).toEqual({});
        expect(getFieldErrors(apiError())).toEqual({});
    });

    it('returns nothing for errors that are not from the API', ()=>{
        expect(getFieldErrors(new Error('boom'))).toEqual({});
        expect(getFieldErrors(undefined)).toEqual({});
    });
});

describe('getErrorCode', ()=>{
    it("reads the backend's reason code", ()=>{
        expect(getErrorCode(apiError(403, { detail : 'Confirm your email.', code : 'email_unverified' })))
            .toBe('email_unverified');
    });

    it('ignores a code that is not a string', ()=>{
        expect(getErrorCode(apiError(400, { code : ['invalid'] }))).toBeUndefined();
        expect(getErrorCode(apiError(400, { code : 42 }))).toBeUndefined();
    });

    it('is undefined without a code, a body or a response', ()=>{
        expect(getErrorCode(apiError(400, { email : ['Bad.'] }))).toBeUndefined();
        expect(getErrorCode(apiError(500))).toBeUndefined();
        expect(getErrorCode(apiError())).toBeUndefined();
    });

    it('is undefined for errors that are not from the API', ()=>{
        expect(getErrorCode(new Error('boom'))).toBeUndefined();
        expect(getErrorCode({ code : 'email_unverified' })).toBeUndefined();
    });
});

describe('getApiErrorMessage', ()=>{
    it("prefers the backend's own detail", ()=>{
        expect(getApiErrorMessage(apiError(403, { detail : 'Only admins can publish content.' })))
            .toBe('Only admins can publish content.');
        expect(getApiErrorMessage(apiError(409, { detail : "This can't be deleted because it's still used by videos." })))
            .toBe("This can't be deleted because it's still used by videos.");
    });

    it('explains a missing connection', ()=>{
        expect(getApiErrorMessage(apiError())).toBe("Couldn't reach Unbox. Check your connection and try again.");
    });

    it('explains rate limiting, even when the backend sends a detail', ()=>{
        expect(getApiErrorMessage(apiError(429, { detail : 'Request was throttled.' })))
            .toBe('Too many attempts. Please wait a while and try again.');
    });

    it('hides server error details', ()=>{
        expect(getApiErrorMessage(apiError(500, { detail : 'Traceback ...' })))
            .toBe('Something went wrong on the server. Please try again later.');
        expect(getApiErrorMessage(apiError(503))).toBe('Something went wrong on the server. Please try again later.');
    });

    it('falls back to a generic 401 and 403 message', ()=>{
        expect(getApiErrorMessage(apiError(401, {}))).toBe('Your session has expired. Please log in again.');
        expect(getApiErrorMessage(apiError(403, {}))).toBe("You don't have permission to perform this action.");
    });

    it('lists validation errors one per line, without the code', ()=>{
        const error = apiError(400, {
            email : ['Enter a valid email address.'],
            password : ['Too short.', 'Too common.'],
            non_field_errors : ['Something is off.'],
            code : 'invalid',
        });
        expect(getApiErrorMessage(error)).toBe(
            'email: Enter a valid email address.\npassword: Too short., Too common.\nSomething is off.',
        );
    });

    it('uses the fallback when there is nothing to say', ()=>{
        expect(getApiErrorMessage(apiError(400, {}))).toBe('Something went wrong. Please try again.');
        expect(getApiErrorMessage(apiError(404))).toBe('Something went wrong. Please try again.');
        expect(getApiErrorMessage(new Error('boom'))).toBe('Something went wrong. Please try again.');
        expect(getApiErrorMessage(new Error('boom'), 'Could not save.')).toBe('Could not save.');
    });

    // DRF sends `ValidationError({'detail': '...'})` as {"detail": ["..."]}
    it('reads a detail sent as a list, like any other detail', ()=>{
        expect(getApiErrorMessage(apiError(400, { detail : ['This upload is no longer in progress.'] })))
            .toBe('This upload is no longer in progress.');
    });

    it('never shows "detail:" as if it were a field', ()=>{
        expect(getApiErrorMessage(apiError(400, { detail : [] }))).toBe('Something went wrong. Please try again.');
        expect(getApiErrorMessage(apiError(400, { detail : [], title : ['Required.'] }))).toBe('title: Required.');
    });

    // the upload hooks use this too
    it('gives the upload hooks the reason a server-side upload step failed', ()=>{
        expect(getApiErrorMessage(apiError(400, {
            detail : ['The uploaded file did not match the expected size. Please upload it again.'],
        }))).toBe('The uploaded file did not match the expected size. Please upload it again.');
        expect(getApiErrorMessage(apiError(400, { detail : ['x'] }), 'The image could not be uploaded.')).toBe('x');
        expect(getApiErrorMessage(apiError(), 'The image could not be uploaded.'))
            .toBe("Couldn't reach Unbox. Check your connection and try again.");
    });
});

describe('getDetailMessage', ()=>{
    it('reads a string detail', ()=>{
        expect(getDetailMessage({ detail : 'Only admins can publish content.' })).toBe('Only admins can publish content.');
    });

    it('joins a list detail', ()=>{
        expect(getDetailMessage({ detail : ['First.'] })).toBe('First.');
        expect(getDetailMessage({ detail : ['First.', 'Second.'] })).toBe('First., Second.');
    });

    it('skips items that are not text', ()=>{
        expect(getDetailMessage({ detail : ['', 3, 'Kept.'] })).toBe('Kept.');
    });

    it.each([
        ['no detail', { title : ['Required.'] }],
        ['an empty list', { detail : [] }],
        ['a list with no text', { detail : [null, ''] }],
        ['an object detail', { detail : { reason : 'x' } }],
        ['null', null],
        ['a string body', 'Bad Request'],
        ['undefined', undefined],
    ])('is null for %s', (_label, data)=>{
        expect(getDetailMessage(data)).toBeNull();
    });
});
