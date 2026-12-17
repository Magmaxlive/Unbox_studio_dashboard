import type { Video } from "../../types/Videos";
import { getActionNote,getAvailableTransitions as getTransitionFor , type SubmissionAction, type Viewer } from "../editorial/editorialPermissions";

export {getEditBlockedReason,getEditPageBlockedReason,canProposeChanges,getDeleteBlockedReason} from '../editorial/editorialPermissions'

// A new file still uploading or processing would swap in after review, unseen
// by the reviewer, so it blocks submitting. A failed one doesn't: the current file stays.
export const isReplacementInProgress = (video:Video) =>
    video.pending_media?.status === 'uploading' || video.pending_media?.status === 'processing';

export const REPLACEMENT_IN_PROGRESS =
    'A new video file is still uploading or processing. Wait for it to finish, or cancel the upload.';

// Mirrors Video.get_submission_errors()
function getVideoSubmissionBlockedReason(video:Video, action:SubmissionAction = 'submitting') : string | null{
    if (!video.category) return `Choose a category before ${action}.`;
    if (!video.thumbnail) return `Add a thumbnail before ${action}.`;
    if (!video.description.trim()) return `Add a description before ${action}.`;

    if (video.source_type === 'upload'){
        const media = video.media;
        if (!media) return `Upload a video before ${action}.`;
        if (media.status === 'failed') return 'The video upload failed . Please upload it again .';
        if (media.status != 'ready') return 'The video is still processing. Please try again in a moment.';
        if (isReplacementInProgress(video)) return REPLACEMENT_IN_PROGRESS;
    } else if (!(video.provider && video.external_id)){
        return `Add a valid video link before ${action}.`
    }

    return null ;
}

export const getAvailableTransitions = (video:Video, user:Viewer) =>
    getTransitionFor(video,user,getVideoSubmissionBlockedReason);

export const getVideoActionNote = (video:Video,user:Viewer) => getActionNote(video,user);