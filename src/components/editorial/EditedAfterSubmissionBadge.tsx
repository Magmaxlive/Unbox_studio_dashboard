import { PencilLine } from 'lucide-react'
import { formatDateTime } from '../../utlis/formatDate'

// The author changed this item after submitting it for review.
const EditedAfterSubmissionBadge = ({ editedAt }:{ editedAt : string | null | undefined }) => {
    if (!editedAt) return null;

    return (
        <span
            className="inline-flex w-fit items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-800"
            title={`Edited ${formatDateTime(editedAt)}`}
        >
            <PencilLine size={12} />
            Edited after submission
        </span>
    )
}

export default EditedAfterSubmissionBadge
