import CommentsPanel from '../comments/CommentsPanel'
import HistorySection from './HistorySection'
import type { BlogStatus } from '../../types/Blogs'
import type { RevisionStatus } from '../../types/Revisions'

interface EditPageDiscussionProps {
    item : { kind : 'blog' | 'video'; id : string; status : BlogStatus };
    // the author's proposed changes to a published or archived item, if any
    revision : { id : string; status : RevisionStatus } | null;
    user : { id : string; role : string } | null;
}

const sectionClass = "rounded-xl border border-gray-200 bg-white p-4 sm:p-5"

const CommentsSection = ({ title, children }:{ title : string; children : React.ReactNode }) => (
    <section className={sectionClass}>
        <h2 className="text-sm font-semibold text-gray-900">{title}</h2>
        <div className="mt-3">{children}</div>
    </section>
)

// Under the edit form: the conversation and the approval history, for the
// item itself and, when the author has proposed changes, for those changes.
// Comments are left out while something is a draft: admins can't see drafts,
// so nobody would read them.
const EditPageDiscussion = ({ item, revision, user }:EditPageDiscussionProps) => {
    const isAdmin = user?.role === 'admin';
    const hint = isAdmin ? undefined : 'Messages between you and the admins reviewing it.';

    return (
        <>
            {revision && revision.status !== 'draft' && (
                <CommentsSection title="Comments on your changes">
                    <CommentsPanel target={{ kind : 'revision', id : revision.id }} isAdmin={isAdmin} hint={hint} />
                </CommentsSection>
            )}

            {item.status !== 'draft' && (
                <CommentsSection title={revision ? `Comments on the ${item.kind}` : 'Comments'}>
                    <CommentsPanel target={{ kind : item.kind, id : item.id }} isAdmin={isAdmin} hint={hint} />
                </CommentsSection>
            )}

            {revision && (
                <HistorySection
                    target={{ kind : 'revision', id : revision.id }}
                    title="History of your changes"
                    currentUserId={user?.id}
                />
            )}

            <HistorySection
                target={{ kind : item.kind, id : item.id }}
                title={revision ? `History of the ${item.kind}` : 'History'}
                currentUserId={user?.id}
            />
        </>
    )
}

export default EditPageDiscussion
