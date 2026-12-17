import type { MediaUsage } from '../../types/Media'

const plural = (count:number, word:string) => `${count} ${word}${count === 1 ? '' : 's'}`;

// The delete confirmation, from GET /media/<id>/usage/
export function describeImageDelete(usage:MediaUsage | undefined) : string {
    if (!usage) return 'Checking where this image is used…';

    if (usage.total === 0) {
        return "This image isn't used anywhere. Deleting it can't be undone.";
    }

    const used = `Used by ${plural(usage.total, 'item')}`;
    if (usage.published > 0) {
        return `${used} (${usage.published} published). Published items will show a placeholder until a new image is added.`;
    }
    return `${used}. ${usage.total === 1 ? 'It' : 'They'} will have no image until a new one is added.`;
}
