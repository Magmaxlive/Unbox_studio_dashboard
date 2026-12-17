import type { ContentActivityAction } from "./ContentActivity";

// One line of an item's (or a revision's) approval history: an event from
// the activity log, or a comment. Newest first.
export interface HistoryEntry {
    id : string;
    type : 'event' | 'comment';
    action : ContentActivityAction | 'comment';
    label : string;
    actor : string | null;
    actor_name : string | null;
    actor_role : 'admin' | 'contributor' | null;
    actor_is_super_admin : boolean;
    // the reason (changes requested, rejected), a note, or the comment's text
    note : string;
    changed_fields : string[];
    from_status : string;
    to_status : string;
    // an internal note (admins only)
    internal : boolean;
    // set for events about proposed changes
    revision : string | null;
    created_at : string;
}
