import { useState } from 'react'
import { ChevronDown, ChevronUp, Plus } from 'lucide-react'
import { toast } from 'sonner'
import ConfirmDialog from '../ui/ConfirmDialog'
import {
    useCreateReviewReason, useDeleteReviewReason, useReorderReviewReasons, useReviewReasons, useUpdateReviewReason,
} from '../../hooks/queries/reviewReasons'
import { REASON_TEXT_MAX, REASON_TITLE_MAX, type ReviewReasonPayload, type ReviewReasonTemplate } from '../../types/ReviewReasons'
import { handleMutationError } from '../../utlis/handleMutationError'
import { moveId } from './reviewReasons'

const labelClass = "mb-1.5 block text-sm font-medium text-gray-700"
const inputClass = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-gray-900"
const errorClass = "mt-1.5 text-xs text-red-600"
const smallButton = "cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium text-white transition disabled:cursor-not-allowed disabled:opacity-50"
const arrowButton = "flex size-7 cursor-pointer items-center justify-center rounded-md bg-gray-500 text-white transition hover:bg-gray-600 disabled:cursor-not-allowed disabled:opacity-30"

// add or edit one reason
const ReasonForm = ({ initial, isSaving, errors, onSave, onCancel }:{
    initial : ReviewReasonPayload;
    isSaving : boolean;
    errors : Record<string, string>;
    onSave : (data:ReviewReasonPayload) => void;
    onCancel : () => void;
}) => {
    const [title, setTitle] = useState(initial.title);
    const [text, setText] = useState(initial.text);
    const [localErrors, setLocalErrors] = useState<Record<string, string>>({});

    const submit = (event:React.FormEvent) => {
        event.preventDefault();
        const found : Record<string, string> = {};
        if (!title.trim()) found.title = 'Add a short title.';
        if (!text.trim()) found.text = 'Add the reason text.';
        setLocalErrors(found);
        if (!Object.keys(found).length) onSave({ title : title.trim(), text : text.trim() });
    }

    const titleError = localErrors.title || errors.title;
    const textError = localErrors.text || errors.text;

    return (
        <form onSubmit={submit} className="space-y-3 rounded-lg border border-gray-200 bg-gray-50 p-4" noValidate>
            <div>
                <label htmlFor="reason-title" className={labelClass}>Title</label>
                <input
                    id="reason-title"
                    value={title}
                    maxLength={REASON_TITLE_MAX}
                    onChange={(e)=>setTitle(e.target.value)}
                    placeholder="e.g. Video is too long"
                    className={inputClass}
                />
                {titleError && <p className={errorClass}>{titleError}</p>}
            </div>
            <div>
                <label htmlFor="reason-text" className={labelClass}>Reason the author sees</label>
                <textarea
                    id="reason-text"
                    rows={3}
                    value={text}
                    maxLength={REASON_TEXT_MAX}
                    onChange={(e)=>setText(e.target.value)}
                    placeholder="e.g. The video is longer than 60 seconds. Please trim it and upload it again."
                    className={inputClass}
                />
                {textError && <p className={errorClass}>{textError}</p>}
            </div>
            <div className="flex justify-end gap-2">
                <button type="button" onClick={onCancel} disabled={isSaving} className={`${smallButton} bg-gray-500 hover:bg-gray-600`}>
                    Cancel
                </button>
                <button type="submit" disabled={isSaving} className={`${smallButton} bg-blue-600 hover:bg-blue-700`}>
                    {isSaving ? 'Saving...' : 'Save'}
                </button>
            </div>
        </form>
    )
}

// Settings > Review reasons (admins): the templates offered when rejecting.
const ReviewReasonsCard = () => {
    const { data:reasons = [], isLoading, isError, refetch } = useReviewReasons();
    const createMutation = useCreateReviewReason();
    const updateMutation = useUpdateReviewReason();
    const deleteMutation = useDeleteReviewReason();
    const reorderMutation = useReorderReviewReasons();

    // 'new', a template id being edited, or null
    const [editing, setEditing] = useState<string | null>(null);
    const [formErrors, setFormErrors] = useState<Record<string, string>>({});
    const [toDelete, setToDelete] = useState<ReviewReasonTemplate | null>(null);

    const startEditing = (id:string) => {
        setFormErrors({});
        setEditing(id);
    }

    const handleCreate = (data:ReviewReasonPayload) => {
        createMutation.mutate(data, {
            onSuccess : ()=>{ setEditing(null); toast.success('Reason added'); },
            onError : (error)=>handleMutationError(error, { setFieldErrors : setFormErrors }),
        });
    }

    const handleUpdate = (id:string, data:ReviewReasonPayload) => {
        updateMutation.mutate({ id, data }, {
            onSuccess : ()=>{ setEditing(null); toast.success('Reason saved'); },
            onError : (error)=>handleMutationError(error, { setFieldErrors : setFormErrors }),
        });
    }

    const toggleActive = (reason:ReviewReasonTemplate) => {
        updateMutation.mutate({ id : reason.id, data : { is_active : !reason.is_active } }, {
            onSuccess : ()=>toast.success(reason.is_active ? 'Reason hidden from the reject dialog' : 'Reason shown in the reject dialog'),
            onError : (error)=>handleMutationError(error),
        });
    }

    const move = (index:number, delta:-1 | 1) => {
        const ids = reasons.map((reason)=>reason.id);
        const next = moveId(ids, index, delta);
        if (next === ids) return;
        reorderMutation.mutate(next, { onError : (error)=>handleMutationError(error) });
    }

    const handleDelete = () => {
        if (!toDelete) return;
        deleteMutation.mutate(toDelete.id, {
            onSuccess : ()=>{ setToDelete(null); toast.success('Reason deleted'); },
            onError : (error)=>{ handleMutationError(error); setToDelete(null); },
        });
    }

    if (isLoading) return <p className="text-sm text-gray-500">Loading reasons...</p>;

    if (isError) {
        return (
            <div className="flex items-center justify-between gap-3">
                <p className="text-sm text-red-600">Couldn't load the reasons.</p>
                <button type="button" onClick={()=>refetch()} className={`${smallButton} bg-gray-900 hover:bg-gray-700`}>Retry</button>
            </div>
        )
    }

    const busy = updateMutation.isPending || reorderMutation.isPending || deleteMutation.isPending;

    return (
        <div className="space-y-4">
            {reasons.length === 0 && editing !== 'new' && (
                <p className="text-sm text-gray-500">No reasons yet. Add one to offer it when rejecting.</p>
            )}

            <ul className="space-y-3">
                {reasons.map((reason, index)=>(
                    <li key={reason.id}>
                        {editing === reason.id ? (
                            <ReasonForm
                                initial={{ title : reason.title, text : reason.text }}
                                isSaving={updateMutation.isPending}
                                errors={formErrors}
                                onSave={(data)=>handleUpdate(reason.id, data)}
                                onCancel={()=>setEditing(null)}
                            />
                        ) : (
                            <div className={`flex items-start gap-3 rounded-lg border p-3 ${reason.is_active ? 'border-gray-200' : 'border-dashed border-gray-200 bg-gray-50'}`}>
                                <div className="flex flex-col gap-1">
                                    <button
                                        type="button"
                                        onClick={()=>move(index, -1)}
                                        disabled={index === 0 || busy}
                                        aria-label={`Move "${reason.title}" up`}
                                        className={arrowButton}
                                    >
                                        <ChevronUp size={14} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={()=>move(index, 1)}
                                        disabled={index === reasons.length - 1 || busy}
                                        aria-label={`Move "${reason.title}" down`}
                                        className={arrowButton}
                                    >
                                        <ChevronDown size={14} />
                                    </button>
                                </div>

                                <div className="min-w-0 flex-1">
                                    <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-gray-900">
                                        {reason.title}
                                        {!reason.is_active && (
                                            <span className="rounded-full bg-gray-200 px-2 py-0.5 text-xs font-medium text-gray-600">Hidden</span>
                                        )}
                                    </p>
                                    <p className="mt-1 line-clamp-2 whitespace-pre-wrap text-sm text-gray-600">{reason.text}</p>
                                </div>

                                <div className="flex shrink-0 flex-wrap justify-end gap-2">
                                    <button type="button" onClick={()=>startEditing(reason.id)} disabled={busy} className={`${smallButton} bg-blue-600 hover:bg-blue-700`}>
                                        Edit
                                    </button>
                                    <button
                                        type="button"
                                        onClick={()=>toggleActive(reason)}
                                        disabled={busy}
                                        className={`${smallButton} ${reason.is_active ? 'bg-gray-500 hover:bg-gray-600' : 'bg-teal-600 hover:bg-teal-700'}`}
                                    >
                                        {reason.is_active ? 'Hide' : 'Show'}
                                    </button>
                                    <button type="button" onClick={()=>setToDelete(reason)} disabled={busy} className={`${smallButton} bg-red-600 hover:bg-red-700`}>
                                        Delete
                                    </button>
                                </div>
                            </div>
                        )}
                    </li>
                ))}
            </ul>

            {editing === 'new' ? (
                <ReasonForm
                    initial={{ title : '', text : '' }}
                    isSaving={createMutation.isPending}
                    errors={formErrors}
                    onSave={handleCreate}
                    onCancel={()=>setEditing(null)}
                />
            ) : (
                <button
                    type="button"
                    onClick={()=>startEditing('new')}
                    className="flex cursor-pointer items-center gap-1.5 rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-gray-700"
                >
                    <Plus size={14} /> Add reason
                </button>
            )}

            <ConfirmDialog
                isOpen={Boolean(toDelete)}
                title="delete this reason?"
                description={`"${toDelete?.title ?? ''}". Items already rejected keep their reason. To keep it for later, hide it instead.`}
                confirmText="delete"
                variant="danger"
                isLoading={deleteMutation.isPending}
                loadingText="Deleting..."
                onConfirm={handleDelete}
                onClose={()=>{ if (!deleteMutation.isPending) setToDelete(null); }}
            />
        </div>
    )
}

export default ReviewReasonsCard
