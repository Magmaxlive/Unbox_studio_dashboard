// what a comment is on: a blog, a video, or proposed changes (a revision)
export type CommentTargetKind = 'blog' | 'video' | 'revision';

export interface CommentTarget {
    kind : CommentTargetKind;
    id : string;
}

export interface ReviewComment {
    id : string;
    body : string;
    // admins only: never shown to the author
    internal : boolean;
    author : string | null;
    author_name : string | null;
    author_role : 'admin' | 'contributor' | null;
    author_is_super_admin : boolean;
    is_mine : boolean;
    can_edit : boolean;
    can_delete : boolean;
    editable_until : string;
    created_at : string;
    edited_at : string | null;
}

export const COMMENT_BODY_MAX = 5000;
