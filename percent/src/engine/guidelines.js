export function moveGuideline(guides, key, y) {
    if (!Number.isFinite(y) || y === guides[key]) return guides;
    return { ...guides, [key]: y };
}
