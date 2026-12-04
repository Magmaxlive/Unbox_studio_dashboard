export type NotificationKind =
    | 'published' | 'rejected' | 'edited' | 'deleted' | 'video_failed'
    | 'submitted' | 'new_application';
    
export interface AppNotification {
    id : string;
    kind : NotificationKind;
    title : string;
    message : string;
    link : string;   //dashboard path
    created_at : string;
    is_read : boolean;
}

export interface NotificationFilter {
    page? : number;
    page_size ? : number;
    unread? : 1;
}