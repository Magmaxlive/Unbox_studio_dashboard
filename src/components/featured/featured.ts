// Move `fromId` to where `toId` is (drag and drop). Same list back when nothing moves.
export function moveTo(ids:string[], fromId:string, toId:string) : string[] {
    const from = ids.indexOf(fromId);
    const to = ids.indexOf(toId);
    if (from === -1 || to === -1 || from === to) return ids;
    const next = [...ids];
    next.splice(from, 1);
    next.splice(to, 0, fromId);
    return next;
}

const pad = (n:number) => String(n).padStart(2, '0');

// ISO time -> the value a <input type="datetime-local"> shows, in local time
export function toLocalInput(iso:string | null) : string {
    if (!iso) return '';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return '';
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

// the input's local value -> ISO for the API (null when empty)
export function fromLocalInput(value:string) : string | null {
    if (!value) return null;
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

// where a featured video stands: on the home page now, waiting for a slot, or expired
export type FeaturedPlacement = 'on_home' | 'waiting' | 'expired';

export function featuredPlacement(
    video:{ id : string; is_expired : boolean },
    homeIds:Set<string>,
) : FeaturedPlacement {
    if (video.is_expired) return 'expired';
    return homeIds.has(video.id) ? 'on_home' : 'waiting';
}
