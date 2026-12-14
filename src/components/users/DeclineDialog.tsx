import { useState } from "react"
import Modal from "../ui/Modal"

interface DeclineDialogProps {
    isOpen : boolean;
    applicantName : string;
    isSubmitting : boolean;
    onConfirm : (reason : string) => void;
    onClose : () => void;
}

const DeclineDialog = ({ isOpen,applicantName, isSubmitting, onConfirm,onClose }:DeclineDialogProps) => {
    const [reason,setReason] = useState('');

    // start empty each time it opens (adjusted during render, not in an effect)
    const [wasOpen,setWasOpen] = useState(isOpen);
    if (isOpen !== wasOpen) {
        setWasOpen(isOpen);
        if (isOpen) setReason('');
    }

    const handleClose = () => { if (!isSubmitting) onClose(); }


  return (
    <Modal 
        isOpen={isOpen}
        onClose={handleClose}
        title="Decline application"
        description={`${applicantName} will be emailed, and their application removed. They can apply again later.`}
    >
        <form
            onSubmit={(e)=>{e.preventDefault(); onConfirm(reason.trim()); }}
            className="space-y-4"
        >
            <div>
                 <label htmlFor="decline-reason" className="mb-1.5 block text-sm font-medium text-gray-700">
                    Reason <span className="font-normal text-gray-400">(optional, included in the email)</span>
                </label>
                <textarea
                    id="decline-reason"
                    rows={4}
                    maxLength={1000}
                    value={reason}
                    onChange={(e)=>setReason(e.target.value)}
                    placeholder="e.g. Please share some links to your previous work when you apply again."
                    className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-sm outline-none transition focus:border-gray-900"
                />
            </div>

            <div className="flex justify-end gap-3 border-t border-gray-100 pt-4">
                <button 
                    type="button"
                    onClick={handleClose}
                    disabled={isSubmitting}
                    className="cursor-pointer rounded-lg bg-gray-500 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-gray-600 disabled:opacity-50"
                >
                    Cancel
                </button>

                <button 
                    type="submit"
                    disabled={isSubmitting}
                    className="cursor-pointer rounded-lg bg-red-600 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                    {isSubmitting ? 'Declining...' : 'Decline application'}
                </button>
            </div>

        </form>
      
    </Modal>
  )
}

export default DeclineDialog
