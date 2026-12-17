import { useState } from 'react'
import { Lock } from 'lucide-react'
import { toast } from 'sonner'
import { useAddComment, useComments, useDeleteComment, useEditComment } from '../../hooks/queries/comments'
import { COMMENT_BODY_MAX, type CommentTarget, type ReviewComment } from '../../types/Comments'
import { formatDateTime } from '../../utlis/formatDate'
import { handleMutationError } from '../../utlis/handleMutationError'
import { commentWriter } from './comments'

const textareaClass = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none transition focus:border-gray-900"
const smallButton = "cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium text-white transition disabled:cursor-not-allowed disabled:opacity-50"

const CommentEntry = ({ comment, target }:{ comment : ReviewComment; target : CommentTarget }) => {
    const editMutation = useEditComment(target);
    const deleteMutation = useDeleteComment(target);
    const [isEditing, setIsEditing] = useState(false);
    const [draft, setDraft] = useState(comment.body);
    const [isConfirmingDelete, setIsConfirmingDelete] = useState(false);
    const [error, setError] = useState('');

    const writer = commentWriter(comment);

    const save = () => {
        const body = draft.trim();
        if (!body) {
            setError('Write a comment first.');
            return;
        }
        editMutation.mutate({ id : comment.id, body }, {
            onSuccess : ()=>{ setIsEditing(false); setError(''); },
            onError : (err)=>handleMutationError(err, { setFieldErrors : (errors)=>setError(errors.body ?? '') }),
        });
    }

    const remove = () => {
        deleteMutation.mutate(comment.id, {
            onSuccess : ()=>toast.success('Comment deleted'),
            onError : (err)=>{ handleMutationError(err); setIsConfirmingDelete(false); },
        });
    }

    return (
        <li className={`rounded-lg border p-3 ${comment.internal ? 'border-amber-200 bg-amber-50' : 'border-gray-100 bg-gray-50'}`}>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                <span className="font-medium capitalize text-gray-800">{writer.name}</span>
                {writer.role && <span className="text-gray-500">{writer.role}</span>}
                {comment.internal && (
                    <span className="flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-800">
                        <Lock size={10} /> Internal note
                    </span>
                )}
                <time dateTime={comment.created_at} className="text-gray-400">
                    {formatDateTime(comment.created_at)}{comment.edited_at ? ' (edited)' : ''}
                </time>
            </div>

            {isEditing ? (
                <div className="mt-2 space-y-2">
                    <textarea
                        aria-label="Edit comment"
                        rows={3}
                        value={draft}
                        maxLength={COMMENT_BODY_MAX}
                        onChange={(e)=>setDraft(e.target.value)}
                        className={textareaClass}
                    />
                    {error && <p className="text-xs text-red-600" role="alert">{error}</p>}
                    <div className="flex justify-end gap-2">
                        <button type="button" onClick={()=>{ setIsEditing(false); setDraft(comment.body); setError(''); }}
                            disabled={editMutation.isPending} className={`${smallButton} bg-gray-500 hover:bg-gray-600`}>
                            Cancel
                        </button>
                        <button type="button" onClick={save} disabled={editMutation.isPending}
                            className={`${smallButton} bg-blue-600 hover:bg-blue-700`}>
                            {editMutation.isPending ? 'Saving...' : 'Save'}
                        </button>
                    </div>
                </div>
            ) : (
                <p className="mt-1.5 whitespace-pre-wrap break-words text-sm text-gray-800">{comment.body}</p>
            )}

            {!isEditing && (comment.can_edit || comment.can_delete) && (
                <div className="mt-2 flex flex-wrap items-center justify-end gap-2">
                    {isConfirmingDelete ? (
                        <>
                            <span className="text-xs text-gray-600">Delete this comment?</span>
                            <button type="button" onClick={()=>setIsConfirmingDelete(false)} disabled={deleteMutation.isPending}
                                className={`${smallButton} bg-gray-500 hover:bg-gray-600`}>
                                Keep
                            </button>
                            <button type="button" onClick={remove} disabled={deleteMutation.isPending}
                                className={`${smallButton} bg-red-600 hover:bg-red-700`}>
                                {deleteMutation.isPending ? 'Deleting...' : 'Delete'}
                            </button>
                        </>
                    ) : (
                        <>
                            {comment.can_edit && (
                                <button type="button" onClick={()=>{ setDraft(comment.body); setIsEditing(true); }}
                                    className={`${smallButton} bg-blue-600 hover:bg-blue-700`}>
                                    Edit
                                </button>
                            )}
                            {comment.can_delete && (
                                <button type="button" onClick={()=>setIsConfirmingDelete(true)}
                                    className={`${smallButton} bg-red-600 hover:bg-red-700`}>
                                    Delete
                                </button>
                            )}
                        </>
                    )}
                </div>
            )}
        </li>
    )
}

interface CommentsPanelProps {
    target : CommentTarget;
    isAdmin : boolean;
    // e.g. "Comments for the author and other admins."
    hint? : string;
}

// The conversation on an item (or on proposed changes): newest last, with a
// box to add one. Admins can make it an internal note the author never sees.
const CommentsPanel = ({ target, isAdmin, hint }:CommentsPanelProps) => {
    const { data:comments = [], isLoading, isError, refetch } = useComments(target);
    const addMutation = useAddComment(target);
    const [body, setBody] = useState('');
    const [internal, setInternal] = useState(false);
    const [error, setError] = useState('');

    const submit = (event:React.FormEvent) => {
        event.preventDefault();
        const trimmed = body.trim();
        if (!trimmed) {
            setError('Write a comment first.');
            return;
        }
        addMutation.mutate({ body : trimmed, internal : isAdmin && internal }, {
            onSuccess : ()=>{ setBody(''); setError(''); },
            onError : (err)=>handleMutationError(err, {
                setFieldErrors : (errors)=>setError(errors.body ?? errors.internal ?? ''),
            }),
        });
    }

    return (
        <div className="space-y-3">
            {hint && <p className="text-xs text-gray-500">{hint}</p>}

            {isLoading && <p className="text-sm text-gray-500">Loading comments...</p>}

            {isError && (
                <div className="flex items-center justify-between gap-3">
                    <p className="text-sm text-red-600">Couldn't load the comments.</p>
                    <button type="button" onClick={()=>refetch()} className={`${smallButton} bg-gray-900 hover:bg-gray-700`}>Retry</button>
                </div>
            )}

            {!isLoading && !isError && comments.length === 0 && (
                <p className="text-sm text-gray-500">No comments yet.</p>
            )}

            {comments.length > 0 && (
                <ul className="space-y-2">
                    {comments.map((comment)=>(
                        <CommentEntry key={comment.id} comment={comment} target={target} />
                    ))}
                </ul>
            )}

            <form onSubmit={submit} className="space-y-2" noValidate>
                <label htmlFor={`comment-${target.kind}-${target.id}`} className="sr-only">Add a comment</label>
                <textarea
                    id={`comment-${target.kind}-${target.id}`}
                    rows={3}
                    value={body}
                    maxLength={COMMENT_BODY_MAX}
                    placeholder={internal ? 'Only admins see this note' : isAdmin ? 'Write to the author' : 'Reply to the admins'}
                    onChange={(e)=>setBody(e.target.value)}
                    className={`${textareaClass} ${internal ? 'border-amber-300 bg-amber-50' : ''}`}
                />
                {error && <p className="text-xs text-red-600" role="alert">{error}</p>}
                <div className="flex flex-wrap items-center justify-between gap-2">
                    {isAdmin ? (
                        <label className="flex cursor-pointer items-center gap-2 text-xs text-gray-700">
                            <input
                                type="checkbox"
                                checked={internal}
                                onChange={(e)=>setInternal(e.target.checked)}
                                className="size-4 cursor-pointer accent-amber-600"
                            />
                            Internal note (admins only)
                        </label>
                    ) : <span />}
                    <button type="submit" disabled={addMutation.isPending}
                        className={`${smallButton} ${internal ? 'bg-amber-600 hover:bg-amber-700' : 'bg-gray-900 hover:bg-gray-700'}`}>
                        {addMutation.isPending ? 'Posting...' : internal ? 'Add note' : 'Post comment'}
                    </button>
                </div>
            </form>
        </div>
    )
}

export default CommentsPanel
