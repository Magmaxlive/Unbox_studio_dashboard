import { getRoleLabel } from '../users/userRole'
import type { HistoryEntry } from '../../types/History'

const DOTS : Record<string, string> = {
    created : 'bg-gray-400',
    edited : 'bg-blue-500',
    submitted : 'bg-amber-500',
    withdrawn : 'bg-gray-400',
    published : 'bg-green-500',
    changes_requested : 'bg-orange-500',
    rejected : 'bg-red-500',
    archived : 'bg-slate-500',
    restored : 'bg-green-500',
    deleted : 'bg-red-500',
    image_removed : 'bg-amber-500',
    revision_submitted : 'bg-amber-500',
    revision_edited : 'bg-blue-500',
    revision_withdrawn : 'bg-gray-400',
    revision_discarded : 'bg-gray-400',
    revision_approved : 'bg-green-500',
    revision_changes_requested : 'bg-orange-500',
    revision_rejected : 'bg-red-500',
    comment : 'bg-blue-300',
};

export const historyDot = (entry:Pick<HistoryEntry, 'action' | 'internal'>) =>
    entry.internal ? 'bg-amber-400' : DOTS[entry.action] ?? 'bg-gray-300';

const FIELD_LABELS : Record<string, string> = {
    title : 'title',
    content : 'content',
    excerpt : 'excerpt',
    category : 'category',
    cover_image : 'cover image',
    description : 'description',
    thumbnail : 'thumbnail',
    source_url : 'video link',
    media_asset : 'video file',
};

// set automatically alongside another field (e.g. a new video link); not worth listing
const HIDDEN_FIELDS = new Set(['provider', 'external_id', 'duration']);

export const historyChangedFields = (fields:string[]) => fields
    .filter((field)=>!HIDDEN_FIELDS.has(field))
    .map((field)=>FIELD_LABELS[field] ?? field)
    .join(', ');

// "You", or the name; admins also get their role ("Content admin" / "Super admin")
export function describeHistoryActor(
    entry:Pick<HistoryEntry, 'actor' | 'actor_name' | 'actor_role' | 'actor_is_super_admin'>,
    currentUserId:string | undefined,
) {
    const isYou = Boolean(entry.actor) && entry.actor === currentUserId;
    return {
        name : isYou ? 'You' : entry.actor_name ?? 'a removed user',
        role : !isYou && entry.actor_role === 'admin' ? getRoleLabel('admin', entry.actor_is_super_admin) : null,
    };
}
