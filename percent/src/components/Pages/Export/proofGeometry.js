// Measure the actual ink, including edited ascenders and overshoots.
export function outlines(font, text) {
    // The generated font contains letters only. Advance spaces without a glyph lookup.
    const paths = [];
    let cursor = 0;
    for (const ch of text) {
        if (ch === " ") {
            cursor += font.unitsPerEm * .32;
            continue;
        }
        const glyph = font.charToGlyph(ch);
        paths.push(glyph.getPath(cursor, 0, font.unitsPerEm));
        cursor += glyph.advanceWidth;
    }
    const boxes = paths.map(path => path.getBoundingBox());
    const left = Math.min(...boxes.map(b => b.x1));
    const right = Math.max(...boxes.map(b => b.x2));
    const top = Math.min(...boxes.map(b => b.y1));
    const bottom = Math.max(...boxes.map(b => b.y2));
    return {
        width: right - left, height: bottom - top,
        letters: paths.map((path, i) => ({
            d: path.toPathData(3),
            inkWidth: boxes[i].x2 - boxes[i].x1,
            center: (boxes[i].x1 + boxes[i].x2 - left - right) / 2,
        })),
        offsetX: -(left + right) / 2, offsetY: -(top + bottom) / 2,
        origin: `translate(${-(left+right)/2} ${-(top+bottom)/2})`,
    };
}

export function fit(run, width, height) {
    return Math.min(width / run.width, height / run.height);
}
