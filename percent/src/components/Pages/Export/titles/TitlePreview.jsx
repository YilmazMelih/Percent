import { useEffect, useRef, useState } from "react";
import { outlines, fit } from "../proofGeometry";
import { renderPress } from "./press";
import { titleBackground } from "./background";

function linePath(font, text, [x, y, width, height, gap = 0]) {
    const run = outlines(font, text);
    const count = run.letters.length - 1;
    const spacing = Math.min(gap, width * .4 / Math.max(count, 1));
    const scale = fit(run, width - spacing * count, height);
    const path = new Path2D();
    run.letters.forEach(({ d }, i) => {
        const transform = new DOMMatrix().translate(x + (i - count/2) * spacing, y)
            .scale(scale).translate(run.offsetX, run.offsetY);
        path.addPath(new Path2D(d), transform);
    });
    return { ink: path, bounds: { y, height: run.height * scale } };
}

// Repeat cropped bands of the actual letters out to the bleed.
function sprint(ctx, lines) {
    ctx.fillStyle = "#f6f1df";
    ctx.fillRect(0, 0, 720, 960);
    ctx.fillStyle = "#ed201a";
    for (const [index, direction] of [[0, -1], [2, 1]]) {
        const path = lines[index];
        if (!path) continue;
        const { y, height } = path.bounds;
        const edge = y + direction * height / 2;
        const distance = direction < 0 ? edge : 960 - edge;
        for (let i = 0; i < 10; i++) {
            const start = distance * Math.pow(i / 10, .64);
            const end = distance * Math.pow((i + 1) / 10, .64);
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, edge + direction * (start + 3), 720, direction * (end - start - 3));
            ctx.clip();
            ctx.translate(direction * (7*i + i*i), direction * (start + 3 + height * .71));
            ctx.fill(path.ink);
            ctx.restore();
        }
        ctx.fill(path.ink);
    }
    ctx.fillStyle = "#11100f";
    if (lines[1]) ctx.fill(lines[1].ink);
}

function renderTitle(ctx, card, font, text) {
    const ink = new Path2D();
    const lines = text.split("\n").map((line, i) => {
        if (!line.trim() || !card.rows[i]) return null;
        const path = linePath(font, line.trim(), card.rows[i]);
        ink.addPath(path.ink);
        return path;
    });
    ctx.fillStyle = "#fffefa";
    switch (card.name) {
        case "Sprint":
            sprint(ctx, lines);
            return;
        case "Paint":
            ctx.fillStyle = "#ffa79f";
            for (let i = 0; i < 10; i++) {
                ctx.save();
                ctx.translate(Math.sin(i*12)*1.3, Math.cos(i*5)*1.8);
                ctx.globalAlpha = .34;
                ctx.fill(ink);
                ctx.restore();
            }
            ctx.fill(ink);
            ctx.clip(ink);
            ctx.fillStyle = "#803f32";
            for (let i = 0; i < 4300; i++) {
                ctx.globalAlpha = .06 + .15 * (i % 7) / 7;
                ctx.fillRect(89 + (i*137.49)%226, 45 + (i*37.83)%175, .6, i%5);
            }
            return;
        case "Sitcom":
            ctx.filter = "blur(3px)";
            ctx.fillRect(66, 757, 658, 9);
            ctx.fillRect(66, 775, 658, 9);
            break;
        case "Credits":
            ctx.fillStyle = "#ffdd62";
            ctx.strokeStyle = "#9d4222";
            ctx.lineJoin = "round";
            ctx.lineWidth = 4;
            ctx.shadowColor = "#732b14";
            ctx.shadowBlur = 9;
            ctx.stroke(ink);
            ctx.filter = "blur(1.2px)";
            break;
    }
    ctx.fill(ink);
}

export default function TitlePreview({ card, font, text, original }) {
    const canvas = useRef(null);
    const [backdrop, setBackdrop] = useState(null);
    const [width, height] = card.size;
    useEffect(() => {
        if (card.src && (!backdrop || original)) return;
        const ctx = canvas.current.getContext("2d");
        ctx.save();
        ctx.scale(2, 2);
        if (card.name === "Press") {
            renderPress(ctx, font, text, card.size);
        } else {
            if (backdrop) ctx.drawImage(backdrop, 0, 0);
            renderTitle(ctx, card, font, text);
        }
        ctx.restore();
    }, [backdrop, original, card, font, text]);

    return (
        <div className="title-frame" style={{ "--ratio": width / height }}>
            {card.src && <img src={card.src} alt={"Original " + card.name} hidden={!original}
                onLoad={e => setBackdrop(titleBackground(card, e.currentTarget))} />}
            <canvas ref={canvas} width={width*2} height={height*2} hidden={!!card.src && original}
                role="img" aria-label={card.name + " — " + text} />
        </div>
    );
}
