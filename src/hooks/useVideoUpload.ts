import { useCallback, useEffect, useRef, useState } from 'react'
import axios from 'axios'
import { useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
    abortVideoUpload,
    completeVideoUpload,
    signVideoParts,
    startVideoUpload,
    type UploadedPart,
} from '../api/media'
import { discardFailedVideoFile } from '../api/videos'
import { videoKeys } from './queries/videos'
import { revisionKeys } from './queries/revisions'
import { checkVideoFile  } from '../utlis/videoFile'
import { getApiErrorMessage } from '../utlis/apiErros'

const PARALLEL_PARTS = 3;
const MAX_ATTEMPTS = 3;

export type UploadPhase = 'idle' | 'checking' | 'uploading' | 'completing' | 'error';

interface UploadState {
    phase : UploadPhase;
    progress : number;     // 0-100
    fileName : string;
    error : string;
}

const IDLE : UploadState = { phase : 'idle', progress : 0, fileName : '', error : '' };

const wait = (ms:number) => new Promise((resolve)=>setTimeout(resolve, ms));

interface UseVideoUploadOptions {
    // the video already has a ready file. The backend keeps it in place
    // (still live if published) until the new one has processed, then swaps it in.
    replacing? : boolean;
    // the author's proposed changes: the file goes to their revision (created
    // first if needed) and never goes live before an admin approves it
    getRevisionId? : () => Promise<string>;
}

// Multipart upload of one video file, straight to S3 (see V3 for the backend).
export function useVideoUpload(videoId:string, { replacing = false, getRevisionId } : UseVideoUploadOptions = {}) {
    const forRevision = Boolean(getRevisionId);
    const queryClient = useQueryClient();
    const [state, setState] = useState<UploadState>(IDLE);

    const controllerRef = useRef<AbortController | null>(null);
    const assetIdRef = useRef<string | null>(null);   // set while S3 holds unfinished parts

    const refreshVideo = useCallback(()=>{
        queryClient.invalidateQueries({ queryKey : videoKeys.detail(videoId) });
        queryClient.invalidateQueries({ queryKey : videoKeys.lists() });
        if (forRevision) queryClient.invalidateQueries({ queryKey : revisionKeys.item('video', videoId) });
    }, [queryClient, videoId, forRevision]);

    // tell the backend to discard unfinished parts (best effort)
    const abortOnServer = useCallback(async ()=>{
        const assetId = assetIdRef.current;
        assetIdRef.current = null;
        if (assetId) {
            await abortVideoUpload(assetId).catch(()=>{});
        }
    }, []);

    const start = useCallback(async (file:File)=>{
        setState({ ...IDLE, phase : 'checking', fileName : file.name });

        // 1. browser-side checks: instant feedback
        const check = await checkVideoFile(file);
        if (check.ok === false) {
            setState({ ...IDLE, phase : 'error', fileName : file.name, error : check.error });
            return;
        }

        const controller = new AbortController();
        controllerRef.current = controller;
        setState({ ...IDLE, phase : 'uploading', fileName : file.name });

        try {
            // 2. start: the backend creates the asset and attaches it to the video
            //    (or, for proposed changes, to the author's revision only)
            const revision = getRevisionId ? await getRevisionId() : undefined;
            const { asset, part_size, part_count } = await startVideoUpload({
                video : videoId,
                file_name : file.name,
                file_size : file.size,
                mime_type : check.mimeType,
                ...(revision ? { revision } : {}),
            });
            assetIdRef.current = asset.id;
            refreshVideo();

            // 3. upload the parts, a few at a time
            const loadedPerPart = new Array<number>(part_count).fill(0);
            const reportProgress = () => {
                const loaded = loadedPerPart.reduce((sum, bytes)=>sum + bytes, 0);
                // 99% max until the backend confirms completion
                const progress = Math.min(99, Math.round((loaded / file.size) * 100));
                setState((current)=>({ ...current, progress }));
            };

            const uploaded : UploadedPart[] = [];
            const queue = Array.from({ length : part_count }, (_, index)=>index + 1);

            const uploadPart = async (partNumber:number) => {
                const blob = file.slice((partNumber - 1) * part_size, Math.min(partNumber * part_size, file.size));

                for (let attempt = 1; ; attempt++) {
                    try {
                        // a fresh signed URL per attempt: nothing expires on slow connections
                        const [{ url }] = await signVideoParts(asset.id, [partNumber]);

                        // plain axios: S3, not our API (no cookies, no CSRF header)
                        const response = await axios.put(url, blob, {
                            signal : controller.signal,
                            onUploadProgress : (event)=>{
                                loadedPerPart[partNumber - 1] = event.loaded;
                                reportProgress();
                            },
                        });

                        const etag = response.headers['etag'];
                        if (!etag) {
                            // the bucket's CORS must expose the ETag header
                            throw new Error('The upload could not be confirmed (missing ETag).');
                        }

                        loadedPerPart[partNumber - 1] = blob.size;
                        reportProgress();
                        uploaded.push({ part_number : partNumber, etag });
                        return;
                    } catch (error) {
                        if (controller.signal.aborted || attempt >= MAX_ATTEMPTS) throw error;
                        loadedPerPart[partNumber - 1] = 0;
                        await wait(1000 * 2 ** (attempt - 1));    // 1 s, 2 s
                    }
                }
            };

            const worker = async () => {
                while (queue.length) {
                    if (controller.signal.aborted) return;
                    const partNumber = queue.shift();
                    if (partNumber !== undefined) await uploadPart(partNumber);
                }
            };

            await Promise.all(Array.from({ length : Math.min(PARALLEL_PARTS, part_count) }, worker));
            if (controller.signal.aborted) return;

            // 4. complete: the backend joins the parts, checks them, starts processing
            setState((current)=>({ ...current, phase : 'completing', progress : 100 }));
            await completeVideoUpload(asset.id, uploaded);
            assetIdRef.current = null;

            setState(IDLE);
            toast.success(forRevision
                ? 'Upload complete. The new file is processing. It goes live when an admin approves your changes.'
                : replacing
                ? 'Upload complete. The new file is processing; the current video stays in place until it\'s ready.'
                : 'Upload complete. The video is being processed.');
            refreshVideo();
        } catch (error) {
            if (controller.signal.aborted) return;   // cancelled: handled by cancel()

            await abortOnServer();
            setState({
                ...IDLE,
                phase : 'error',
                fileName : file.name,
                error : axios.isAxiosError(error) && error.response
                    ? getApiErrorMessage(error, undefined, { omitSingleFieldName : true })
                    : (error instanceof Error ? error.message : 'The upload failed. Please try again.'),
            });
            refreshVideo();
        } finally {
            if (controllerRef.current === controller) controllerRef.current = null;
        }
    }, [videoId, replacing, getRevisionId, forRevision, refreshVideo, abortOnServer]);

    const cancel = useCallback(async ()=>{
        controllerRef.current?.abort();
        controllerRef.current = null;
        await abortOnServer();
        setState(IDLE);
        toast.info(forRevision
            ? 'Upload cancelled. The live video is unchanged.'
            : replacing ? 'Upload cancelled. The current video is unchanged.' : 'Upload cancelled');
        refreshVideo();
    }, [replacing, forRevision, abortOnServer, refreshVideo]);

    // an unfinished upload left on the video (another tab, a closed page):
    // discard it so the video can be submitted again. Only its uploader can.
    const discardUnfinished = useCallback(async (assetId:string)=>{
        try {
            await abortVideoUpload(assetId);
            toast.info('Unfinished upload discarded');
        } catch (error) {
            toast.error(getApiErrorMessage(error, 'This upload could not be discarded.'));
        } finally {
            refreshVideo();
        }
    }, [refreshVideo]);

    // a replacement that failed processing: forget it (the current file stays)
    const discardFailed = useCallback(async ()=>{
        try {
            const video = await discardFailedVideoFile(videoId);
            queryClient.setQueryData(videoKeys.detail(videoId), video);
            toast.info('Failed file discarded');
        } catch (error) {
            toast.error(getApiErrorMessage(error, "This file couldn't be discarded."));
        } finally {
            refreshVideo();
        }
    }, [videoId, queryClient, refreshVideo]);

    const dismissError = useCallback(()=>setState(IDLE), []);

    // leaving the page mid-upload: stop the parts and discard them on S3
    useEffect(()=>()=>{
        if (controllerRef.current) {
            controllerRef.current.abort();
            const assetId = assetIdRef.current;
            if (assetId) abortVideoUpload(assetId).catch(()=>{});
        }
    }, []);

    const isBusy = state.phase === 'checking' || state.phase === 'uploading' || state.phase === 'completing';

    return { ...state, isBusy, start, cancel, discardUnfinished, discardFailed, dismissError };
}