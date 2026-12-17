import type { Blog } from './Blogs'
import type { Video, VideoFileStatus, VideoProvider, VideoSourceType } from './Videos'

type CategoryDetail = Blog['category_detail'];
type ImageDetail = Blog['cover_image_detail'];

// A contributor's proposed changes to their own published or archived item.
// The live item is unchanged until an admin approves them.
// changes_requested: back with the author (still open); rejected: closed, the live item is unchanged
export type RevisionStatus = 'draft' | 'pending' | 'changes_requested' | 'rejected' | 'approved' | 'withdrawn';
export type RevisionKind = 'blog' | 'video';
export type RevisionAction = 'submit' | 'withdraw' | 'approve' | 'request_changes' | 'reject';

// on the item (detail and lists): its open revision, if this user may see it
export interface OpenRevisionSummary {
    id : string;
    status : RevisionStatus;
    updated_at : string;
}

// a video file proposed in a revision (uploads only)
export interface RevisionMedia {
    id : string;
    status : VideoFileStatus;
    failure_reason : string;
    file_name : string;
    duration : string | null;
    width : number | null;
    height : number | null;
    mp4_url : string | null;     // a signed link once ready
    poster_url : string | null;
}

// What the item would become: proposed values for changed fields, live values for the rest
export interface BlogRevisionValues {
    title : string;
    content : string;
    excerpt : string;
    category : string | null;
    category_detail : CategoryDetail;
    cover_image : string | null;
    cover_image_detail : ImageDetail;
}

export interface VideoRevisionValues {
    title : string;
    description : string;
    category : string | null;
    category_detail : CategoryDetail;
    thumbnail : string | null;
    thumbnail_detail : ImageDetail;
    source_url? : string;          // embeds only
    provider : VideoProvider;
    external_id : string;
    player_url : string;
}

export interface RevisionItemSummary {
    id : string;
    title : string;
    slug : string;
    status : Blog['status'];
    contributor_name : string;
    source_type : VideoSourceType | null;
}

// one changed field: live value and proposed value
export type RevisionDiffEntry =
    | { field : 'title' | 'excerpt' | 'description' | 'content'; label : string; old : string; new : string }
    | { field : 'category'; label : string; old : CategoryDetail; new : CategoryDetail }
    | { field : 'cover_image' | 'thumbnail'; label : string; old : ImageDetail; new : ImageDetail }
    | { field : 'source_url'; label : string; old : { url : string; player_url : string }; new : { url : string; player_url : string } }
    | { field : 'media_asset'; label : string; old : Video['media']; new : RevisionMedia | null };

interface RevisionBase {
    id : string;
    item : RevisionItemSummary;
    author : string;
    author_name : string;
    status : RevisionStatus;
    changed_fields : string[];
    media : RevisionMedia | null;
    diff : RevisionDiffEntry[];
    submitted_at : string | null;
    edited_after_submission_at : string | null;
    reviewed_at : string | null;
    reviewed_by : string | null;
    rejection_reason : string;
    created_at : string;
    updated_at : string;
}

export interface BlogRevision extends RevisionBase { kind : 'blog'; values : BlogRevisionValues }
export interface VideoRevision extends RevisionBase { kind : 'video'; values : VideoRevisionValues }
export type Revision = BlogRevision | VideoRevision;

// what the form sends: only the fields that changed (live field names)
export interface BlogRevisionPayload {
    title? : string;
    content? : string;
    excerpt? : string;
    category? : string | null;
    cover_image? : string | null;
}

export interface VideoRevisionPayload {
    title? : string;
    description? : string;
    category? : string | null;
    thumbnail? : string | null;
    source_url? : string;
    media_asset? : null;    // drop the proposed new file
}
