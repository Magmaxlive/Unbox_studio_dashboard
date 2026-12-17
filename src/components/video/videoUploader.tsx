import { useEffect, useRef, useState } from 'react'
import { AlertTriangle, Film, Loader2, Upload, X } from 'lucide-react'
import type { Video } from '../../types/Videos'
import type { VideoRevision } from '../../types/Revisions'
import { useVideoUpload } from '../../hooks/useVideoUpload'
import VideoPlayer from './VideoPlayer'

interface VideoUploaderProps {
    video : Video;
    disabled? : boolean;
    onBusyChange? : (busy:boolean) => void;
    // a file chosen on /videos/new: starts uploading as soon as this mounts
    autoStartFile? : File | null;
    // the author's proposed changes to a published or archived video: a new file
    // goes to the revision and stays out of sight until an admin approves it
    proposal? : {
        revision : VideoRevision | null;
        getRevisionId : () => Promise<string>;
        onRemoveNewFile : () => void;
    };
}

const ACCEPT = 'video/mp4,video/quicktime,.mp4,.mov,.m4v';

// The replacement on its way: the current file stays until this one is ready.
const PendingReplacement = ({ video, onDiscard, onDiscardFailed, disabled }:{
    video:Video;
    onDiscard:(assetId:string)=>void;
    onDiscardFailed:()=>void;
    disabled:boolean;
}) => {
    const pending = video.pending_media;
    if (!pending) return null;

    const name = pending.file_name ? <span className="font-medium">{pending.file_name}</span> : 'the new file';
    const stays = video.status === 'published' ? 'stays live' : 'stays in place';

    if (pending.status === 'processing') {
        return (
            <div className="flex items-start gap-2 rounded-lg border border-amber-100 bg-amber-50 p-3 text-sm text-amber-800">
                <Loader2 size={16} className="mt-0.5 shrink-0 animate-spin" />
                <div>
                    <p>Processing {name}…</p>
                    <p className="mt-0.5 text-xs text-amber-700">
                        The current video {stays} until it's ready, then it's swapped in automatically.
                        You can leave this page.
                    </p>
                </div>
            </div>
        );
    }

    if (pending.status === 'failed') {
        return (
            <div className="flex items-start justify-between gap-3 rounded-lg border border-red-100 bg-red-50 p-3 text-sm text-red-700">
                <div className="flex items-start gap-2">
                    <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                    <div>
                        <p>{name} couldn't be processed.</p>
                        {pending.failure_reason && <p className="mt-0.5 text-xs">{pending.failure_reason}</p>}
                        <p className="mt-0.5 text-xs text-red-600">
                            The current video is still in place. Upload another file to try again.
                        </p>
                    </div>
                </div>
                <button
                    type="button"
                    onClick={onDiscardFailed}
                    disabled={disabled}
                    className="shrink-0 cursor-pointer rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    Discard
                </button>
            </div>
        );
    }

    if (pending.status === 'uploading' || pending.status === 'pending') {
        return (
            <div className="flex items-start justify-between gap-3 rounded-lg border border-amber-100 bg-amber-50 p-3 text-sm text-amber-800">
                <p className="flex items-start gap-2">
                    <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                    <span>
                        An upload of {name} didn't finish. Discard it or upload the file again
                        before submitting. The current video is unchanged.
                    </span>
                </p>
                <button
                    type="button"
                    onClick={()=>onDiscard(pending.id)}
                    className="shrink-0 cursor-pointer rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-amber-700"
                >
                    Discard
                </button>
            </div>
        );
    }

    return null;
}

// The new file in the author's proposed changes: not live until approved.
const ProposedFile = ({ video, revision, onDiscardUnfinished, onRemove, disabled }:{
    video:Video;
    revision:VideoRevision | null;
    onDiscardUnfinished:(assetId:string)=>void;
    onRemove:()=>void;
    disabled:boolean;
}) => {
    const media = revision?.media;
    if (!media) return null;

    const name = media.file_name ? <span className="font-medium">{media.file_name}</span> : 'The new file';
    const removeButton = (
        <button
            type="button"
            onClick={onRemove}
            disabled={disabled}
            className="shrink-0 cursor-pointer rounded-lg bg-red-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
            Remove new file
        </button>
    );

    return (
        <div className="space-y-2 rounded-xl border border-blue-100 bg-blue-50/50 p-3">
            <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-gray-900">New file (not live yet)</p>
                {(media.status === 'ready' || media.status === 'failed') && removeButton}
            </div>

            {media.status === 'ready' && (
                <VideoPlayer video={{ ...video, media, pending_media : null }} />
            )}

            {media.status === 'processing' && (
                <p className="flex items-start gap-2 text-sm text-amber-800">
                    <Loader2 size={16} className="mt-0.5 shrink-0 animate-spin" />
                    <span>
                        Processing {name}… You can submit your changes meanwhile. An admin can approve them once it's ready.
                    </span>
                </p>
            )}

            {media.status === 'failed' && (
                <div className="flex items-start gap-2 text-sm text-red-700">
                    <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                    <div>
                        <p>{name} couldn't be processed.</p>
                        {media.failure_reason && <p className="mt-0.5 text-xs">{media.failure_reason}</p>}
                        <p className="mt-0.5 text-xs">Remove it, or upload another file.</p>
                    </div>
                </div>
            )}

            {(media.status === 'uploading' || media.status === 'pending') && (
                <div className="flex items-start justify-between gap-3 text-sm text-amber-800">
                    <p className="flex items-start gap-2">
                        <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                        <span>An upload of {name} didn't finish. Discard it or upload the file again.</span>
                    </p>
                    <button
                        type="button"
                        onClick={()=>onDiscardUnfinished(media.id)}
                        className="shrink-0 cursor-pointer rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-amber-700"
                    >
                        Discard
                    </button>
                </div>
            )}
        </div>
    );
}

const VideoUploader = ({ video, disabled = false, onBusyChange, autoStartFile, proposal }:VideoUploaderProps) => {
    // a ready file stays in place (live, if published) until a new one has processed
    const replacing = video.media?.status === 'ready';
    const upload = useVideoUpload(video.id, { replacing, getRevisionId : proposal?.getRevisionId });
    const inputRef = useRef<HTMLInputElement>(null);
    const [isDragging, setIsDragging] = useState(false);
    const autoStartedRef = useRef(false);

    useEffect(()=>{
        onBusyChange?.(upload.isBusy);
    }, [upload.isBusy, onBusyChange]);

    useEffect(()=>{
        if (autoStartFile && !autoStartedRef.current) {
            autoStartedRef.current = true;
            upload.start(autoStartFile);
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [autoStartFile]);

    const hasFile = Boolean(video.media);

    const pickFile = (files:FileList | null) => {
        const file = files?.[0];
        if (file && !disabled) upload.start(file);
        if (inputRef.current) inputRef.current.value = '';   // allow picking the same file again
    };

    // ── uploading ──
    if (upload.isBusy) {
        const label = upload.phase === 'checking'
            ? 'Checking the file…'
            : upload.phase === 'completing'
                ? 'Finishing upload…'
                : `Uploading… ${upload.progress}%`;

        return (
            <div className="rounded-xl border border-gray-200 bg-gray-50 p-5">
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900">{label}</p>
                        <p className="mt-0.5 truncate text-xs text-gray-500">{upload.fileName}</p>
                    </div>
                    {upload.phase === 'uploading' && (
                        <button
                            type="button"
                            onClick={upload.cancel}
                            className="flex shrink-0 cursor-pointer items-center gap-1 rounded-lg bg-gray-500 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-gray-600"
                        >
                            <X size={12} /> Cancel
                        </button>
                    )}
                </div>

                <div
                    className="mt-4 h-2 overflow-hidden rounded-full bg-gray-200"
                    role="progressbar"
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={upload.progress}
                    aria-label="Upload progress"
                >
                    <div
                        className="h-full rounded-full bg-blue-600 transition-[width] duration-300"
                        style={{ width : `${upload.phase === 'checking' ? 0 : upload.progress}%` }}
                    />
                </div>

                <p className="mt-3 text-xs text-gray-500">
                    Please keep this page open until the upload finishes.
                    {proposal
                        ? ' The live video stays as it is until an admin approves your changes.'
                        : replacing && ` The current video ${video.status === 'published' ? 'stays live' : 'stays in place'} meanwhile.`}
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-3">
            {upload.phase === 'error' && (
                <div className="flex items-start justify-between gap-3 rounded-lg border border-red-100 bg-red-50 p-3">
                    <p className="flex items-start gap-2 text-sm text-red-700">
                        <AlertTriangle size={16} className="mt-0.5 shrink-0" />
                        {upload.error}
                    </p>
                    <button
                        type="button"
                        onClick={upload.dismissError}
                        aria-label="Dismiss"
                        className="shrink-0 cursor-pointer text-red-400 hover:text-red-700"
                    >
                        <X size={14} />
                    </button>
                </div>
            )}

            {/* the current file (or its state) */}
            {proposal && hasFile && <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Live video</p>}
            {hasFile && <VideoPlayer video={video} />}

            {proposal ? (
                <ProposedFile
                    video={video}
                    revision={proposal.revision}
                    onDiscardUnfinished={upload.discardUnfinished}
                    onRemove={proposal.onRemoveNewFile}
                    disabled={disabled}
                />
            ) : (
                <PendingReplacement
                    video={video}
                    onDiscard={upload.discardUnfinished}
                    onDiscardFailed={upload.discardFailed}
                    disabled={disabled}
                />
            )}

            <div
                onDragOver={(e)=>{ e.preventDefault(); setIsDragging(true); }}
                onDragLeave={()=>setIsDragging(false)}
                onDrop={(e)=>{ e.preventDefault(); setIsDragging(false); pickFile(e.dataTransfer.files); }}
                className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 text-center transition ${
                    hasFile ? 'py-5' : 'py-10'
                } ${isDragging ? 'border-blue-500 bg-blue-50' : 'border-gray-300'}`}
            >
                {!hasFile && <Film size={28} className="text-gray-400" />}
                <p className="text-sm text-gray-600">
                    {hasFile ? 'Drop a new file here to replace it, or' : 'Drop your video here, or'}
                </p>
                {proposal ? (
                    <p className="text-xs text-gray-500">
                        The live video stays as it is until an admin approves your changes.
                    </p>
                ) : replacing && video.status === 'published' && (
                    <p className="text-xs text-gray-500">
                        The current video stays live until the new one is ready.
                    </p>
                )}
                <button
                    type="button"
                    onClick={()=>inputRef.current?.click()}
                    disabled={disabled}
                    className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    <Upload size={14} />
                    {proposal ? 'Upload a new file' : hasFile ? 'Replace video file' : 'Choose video'}
                </button>
                <p className="text-xs text-gray-400">MP4 or MOV · up to 60 seconds · max 500 MB</p>
                <input
                    ref={inputRef}
                    type="file"
                    accept={ACCEPT}
                    className="hidden"
                    onChange={(e)=>pickFile(e.target.files)}
                />
            </div>
        </div>
    );
}

export default VideoUploader