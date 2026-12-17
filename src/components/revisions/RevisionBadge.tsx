import { GitPullRequestArrow } from 'lucide-react'
import type { OpenRevisionSummary, RevisionStatus } from '../../types/Revisions'
import { REVISION_STATUS_CONFIG, revisionListLabel } from './revisionStatus'

// "Changes: in review" (the form and the preview)
export const RevisionStatusChip = ({ status }:{ status : RevisionStatus }) => {
    const config = REVISION_STATUS_CONFIG[status];
    return (
        <span className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-sm font-medium ${config.className}`}>
            <GitPullRequestArrow size={14} />
            Changes: {config.label}
        </span>
    )
}

// the small badge on list rows
const RevisionBadge = ({ revision }:{ revision : OpenRevisionSummary | null | undefined }) => {
    const label = revision ? revisionListLabel(revision.status) : null;
    if (!revision || !label) return null;

    return (
        <span
            className={`inline-flex w-fit items-center gap-1 whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ${REVISION_STATUS_CONFIG[revision.status].className}`}
            title="Proposed changes to the live version"
        >
            <GitPullRequestArrow size={12} />
            {label}
        </span>
    )
}

export default RevisionBadge
