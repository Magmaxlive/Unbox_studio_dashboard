export type ContentActivityAction =
| "created" | "edited" | "submitted" | "withdrawn" | "published" | "changes_requested" | "rejected" | "archived" | "restored" | "deleted"
| "image_removed"
| "revision_submitted" | "revision_edited" | "revision_withdrawn" | "revision_discarded"
| "revision_approved" | "revision_changes_requested" | "revision_rejected" ;

export interface ContentActivity {
    id : string;
    action : ContentActivityAction;
    action_label : string;
    actor : string | null;
    actor_name : string | null;
    from_status : string;
    to_status : string;
    note : string;
    changed_fields : string[];
    created_at : string;
}