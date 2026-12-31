// Work only in the title regions. Fill the old lettering from surrounding
// colours at successively finer scales, leaving credits and artwork intact.
function clearLettering(ctx, [x, y, w, h], matches) {
    const pixels = ctx.getImageData(x, y, w, h);
    const data = pixels.data;
    const mask = new Uint8Array(w * h);
    for (let i = 0; i < mask.length; i++) {
        const p = i * 4;
        if (!matches(data[p], data[p + 1], data[p + 2])) continue;
        const col = i % w;
        const row = Math.floor(i / w);
        for (let j = Math.max(0, row - 3); j <= Math.min(h - 1, row + 3); j++) {
            mask.fill(1, j * w + Math.max(0, col - 3), j * w + Math.min(w, col + 4));
        }
    }
    const patch = document.createElement("canvas");
    patch.width = w;
    patch.height = h;
    const layer = patch.getContext("2d");
    for (let i = 0; i < mask.length; i++) if (mask[i]) data[4*i+3] = 0;
    layer.putImageData(pixels, 0, 0);
    const levels = [patch];
    while (levels.at(-1).width > 1 || levels.at(-1).height > 1) {
        const prev = levels.at(-1);
        const smaller = document.createElement("canvas");
        smaller.width = Math.ceil(prev.width / 2);
        smaller.height = Math.ceil(prev.height / 2);
        smaller.getContext("2d").drawImage(prev, 0, 0, smaller.width, smaller.height);
        levels.push(smaller);
    }
    while (levels.length > 1) {
        const small = levels.pop();
        const large = levels.at(-1);
        const dest = large.getContext("2d");
        dest.globalCompositeOperation = "destination-over";
        dest.drawImage(small, 0, 0, large.width, large.height);
    }
    // Keep the reconstructed patch opaque even at the centre of broad strokes.
    const filled = layer.getImageData(0, 0, w, h);
    for (let i = 3; i < filled.data.length; i += 4) filled.data[i] = 255;
    ctx.putImageData(filled, x, y);
}

export function titleBackground(card, image) {
    const canvas = document.createElement("canvas");
    [canvas.width, canvas.height] = card.size;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (card.areas) {
        ctx.drawImage(image, 0, 0, ...card.size);
        for (const area of card.areas) clearLettering(ctx, area, card.matches);
    } else {
        ctx.fillStyle = "#050405";
        ctx.fillRect(0, 0, ...card.size);
    }
    return canvas;
}
