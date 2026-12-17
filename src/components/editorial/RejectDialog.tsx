import { useState } from 'react'
import Modal from '../ui/Modal'
import type { BulkNoun } from '../bulk/bulkActions'
import { useReviewReasons } from '../../hooks/queries/reviewReasons'

// request_changes: back to the author to fix and resubmit; reject: final
export type ReasonMode = 'request_changes' | 'reject';

interface RejectDialogProps {
    isOpen : boolean;
    mode : ReasonMode;
    noun : BulkNoun;
    itemTitle : string;
    isSubmitting : boolean;
    apiFieldErrors : Record<string, string>;
    onConfirm : (reason:string) => void;
    onClose : () => void;
}

const COPY = {
    request_changes : {
        title : () => 'Request changes',
        description : (item:string) => `The author sees this, edits "${item}" and sends it again.`,
        missing : 'Please tell the author what needs to change',
        submit : () => 'Send back',
        submitting : 'Sending...',
        button : 'bg-orange-600 hover:bg-orange-700',
    },
    reject : {
        title : (noun:string) => `Reject ${noun}`,
        description : (item:string) =>
            `This is final. The author sees the reason but can't edit or resubmit "${item}". To let them fix it, request changes instead.`,
        missing : 'Please give the author a reason',
        submit : (noun:string) => `Reject ${noun}`,
        submitting : 'Rejecting...',
        button : 'bg-red-600 hover:bg-red-700',
    },
} as const;

// The reason box for "Request changes" and "Reject": a reason is required,
// and a ready-made one (Settings > Review reasons) can fill it in.
function RejectDialog({isOpen, mode, noun, itemTitle, isSubmitting, apiFieldErrors, onConfirm, onClose}:RejectDialogProps) {
    const [reason, setReason] = useState('');
    const [localError, setLocalError] = useState('');
    const copy = COPY[mode];

    const templates = useReviewReasons({ activeOnly : true, enabled : isOpen });

    // start fresh each time the dialog opens (adjusted during render, not in an effect)
    const [wasOpen,setWasOpen] = useState(isOpen);
    if (isOpen !== wasOpen) {
        setWasOpen(isOpen);
        if (isOpen) {
            setReason('');
            setLocalError('');
        }
    }

    const handleClose = () => {
        if (isSubmitting) return;
        onClose();
    }

    const handleSubmit = (event:React.FormEvent) => {
        event.preventDefault();

        const trimmed = reason.trim();
        if (!trimmed) {
            setLocalError(copy.missing);
            return;
        }

        setLocalError('');
        onConfirm(trimmed);
    }

    const errorMessage = localError || apiFieldErrors.reason;

  return (
    <Modal
        isOpen={isOpen}
        onClose={handleClose}
        title={copy.title(noun.singular)}
        description={copy.description(itemTitle)}
    >
        <form onSubmit={handleSubmit} className='space-y-4'>
            <div>
                {Boolean(templates.data?.length) && (
                    <div className="mb-3">
                        <label htmlFor="reject-template" className="mb-1.5 block text-sm font-medium text-gray-700">
                            Use a template
                        </label>
                        <select
                            id="reject-template"
                            value=""
                            disabled={isSubmitting}
                            onChange={(e)=>{
                                const picked = templates.data?.find((template)=>template.id === e.target.value);
                                if (picked) {
                                    setReason(picked.text);
                                    setLocalError('');
                                }
                            }}
                            className="w-full cursor-pointer rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm outline-none transition focus:border-gray-900"
                        >
                            <option value="">Choose a reason to fill in below…</option>
                            {templates.data?.map((template)=>(
                                <option key={template.id} value={template.id}>{template.title}</option>
                            ))}
                        </select>
                    </div>
                )}

                <label htmlFor="reject-reason" className="mb-1.5 block text-sm font-medium text-gray-700">
                    Reason
                </label>

                <textarea
                    name="reject-reason"
                    id="reject-reason"
                    rows={4}
                    placeholder={noun.singular === 'video'
                        ? 'e.g. The audio is hard to hear in the first half. Please re-upload with clearer sound.'
                        : 'e.g. Please add sources for the statistics in the second section.'}
                    value={reason}
                    aria-invalid={Boolean(errorMessage)}
                    onChange={(e)=>setReason(e.target.value)}
                    className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none transition focus:border-gray-900"
                />

                {errorMessage && (
                    <p className="mt-1.5 text-xs text-red-500" role='alert'>{errorMessage}</p>
                )}
            </div>

            <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
                <button
                    type='button'
                    onClick={handleClose}
                    disabled={isSubmitting}
                    className="cursor-pointer rounded-lg bg-gray-500 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-gray-600 disabled:opacity-50"
                >
                    Cancel
                </button>

                <button
                    type="submit"
                    disabled={isSubmitting}
                    className={`cursor-pointer rounded-lg px-5 py-2.5 text-sm font-medium text-white transition disabled:cursor-not-allowed disabled:opacity-50 ${copy.button}`}
                >
                    {isSubmitting ? copy.submitting : copy.submit(noun.singular)}
                </button>
            </div>
        </form>
    </Modal>
  )
}

export default RejectDialog
