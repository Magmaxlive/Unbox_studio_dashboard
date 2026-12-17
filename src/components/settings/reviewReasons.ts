// Move one id up (-1) or down (+1). Returns the same list when it can't move.
export function moveId(ids:string[], index:number, delta:-1 | 1) : string[] {
    const target = index + delta;
    if (index < 0 || index >= ids.length || target < 0 || target >= ids.length) return ids;
    const next = [...ids];
    [next[index], next[target]] = [next[target], next[index]];
    return next;
}
