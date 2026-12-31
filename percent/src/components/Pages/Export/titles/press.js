import { outlines, fit } from "../proofGeometry";

const orange = "#ff5010";
const black = "#12100e";
const paper = "#fff3d7";

// A repeatable ink texture keeps the thumbnail and enlarged print identical.
let grain;
function printGrain() {
    if (grain) return grain;
    grain = document.createElement("canvas");
    grain.width = grain.height = 384;
    const ctx = grain.getContext("2d");
    const pixels = ctx.createImageData(384, 384);
    let seed = 73;
    for (let i = 0; i < pixels.data.length; i += 4) {
        seed = Math.imul(1664525, seed) + 1013904223 | 0;
        const tone = seed > 0 ? 255 : 0;
        pixels.data.fill(tone, i, i + 3);
        pixels.data[i + 3] = ((seed >>> 16) & 255) > 249 ? 115 : (seed >>> 8) & 31;
    }
    ctx.putImageData(pixels, 0, 0);
    return grain;
}

function headline(ctx, font, text, x, y, width, height, color) {
    if (!text) return;
    const run = outlines(font, text);
    const scale = fit(run, width, height);
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(scale, scale);
    ctx.translate(run.offsetX, run.offsetY);
    ctx.fillStyle = color;
    for (const letter of run.letters) ctx.fill(new Path2D(letter.d));
    ctx.restore();
}

export function renderPress(ctx, font, text, [width, height]) {
    const [top, middle, third, bottom] = text.split("\n").map(line => line.trim());
    ctx.fillStyle = orange;
    ctx.fillRect(0, 0, width, height);
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.rotate(-.105);
    ctx.fillStyle = black;
    ctx.fillRect(-460, -201, 920, 304);
    ctx.fillStyle = paper;
    ctx.fillRect(-460, 102, 920, 170);
    headline(ctx, font, top, 22, -326, 754, 263, black);
    headline(ctx, font, middle, -137, -48, 436, 288, paper);
    // Off-register circular overprint across the second and third bands.
    ctx.save();
    ctx.translate(247, -58);
    ctx.strokeStyle = orange;
    ctx.lineWidth = 15;
    for (let r = 14; r < 175; r += 26) {
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.stroke();
    }
    ctx.restore();
    headline(ctx, font, third, 0, 187, 756, 173, black);
    headline(ctx, font, bottom, -23, 376, 755, 205, black);
    ctx.restore();
    ctx.fillStyle = ctx.createPattern(printGrain(), "repeat");
    ctx.fillRect(0, 0, width, height);
}
