// A ready-made reason for rejecting. Picking one only fills the reason box.
export interface ReviewReasonTemplate {
    id : string;
    title : string;
    text : string;
    is_active : boolean;
    order : number;
    created_at : string;
    updated_at : string;
}

export interface ReviewReasonPayload {
    title : string;
    text : string;
}

export const REASON_TITLE_MAX = 100;
export const REASON_TEXT_MAX = 2000;
