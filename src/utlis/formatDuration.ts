// "20.29" -> "0:20"
export function formatDuration(seconds:string | null) : string {
    if (!seconds) return '';
    const total = Math.round(Number(seconds));
    return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`;
}
