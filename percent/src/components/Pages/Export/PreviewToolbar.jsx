import { useId, useMemo, useRef, useState } from "react";
import { buildOpenTypeFont } from "../EditorPage/exportGlyphBasePath";
import { getHydratedExportPayload } from "./fontData";
import "./PreviewToolbar.css";

const layouts = ["Display", "Editorial", "Specimen", "Rhythm", "Orbit", "Contrast"];
const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const defaultWord = "Forma";

// Measure the actual ink, including edited ascenders and overshoots.
function outlines(font, text) {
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
            center: (boxes[i].x1 + boxes[i].x2 - left - right) / 2,
        })),
        origin: `translate(${-(left+right)/2} ${-(top+bottom)/2})`,
    };
}

function fit(run, width, height) {
    return Math.min(width / run.width, height / run.height);
}

function Line({ run, x = 180, y, width = 312, height, align = 0, track = false }) {
    const scale = fit(run, width, height);
    const center = x + align * (width - run.width * scale) / 2;
    return (
        <g transform={`translate(${center} ${y})`}>
            {run.letters.map(({ d }, i) => (
                <g key={i} className={track ? "proof-track" : undefined}
                    style={track ? { "--spread": run.letters.length === 1 ? 0 : i / (run.letters.length - 1) - .5 } : undefined}>
                    <path d={d} transform={`scale(${scale}) ${run.origin}`} />
                </g>
            ))}
        </g>
    );
}

function Composition({ font, word, layout }) {
    const id = useId();
    const run = outlines(font, word);
    const initial = word[0];
    switch (layout) {
        case "Display":
            return <g className="proof-display">
                <Line run={run} y={240} width={260} height={210} track />
            </g>;
        case "Editorial":
            return <>
                <g className="proof-lead">
                    <Line run={outlines(font, initial)} x={128} y={145} width={208} height={242} align={-1} />
                </g>
                <Line run={run} y={342} height={82} align={-1} />
                {["The shape of a letter", "The rhythm of a word"].map((line, i) =>
                    <Line key={line} run={outlines(font, line)} x={253} y={430+i*18} width={166} height={14} align={-1} />)}
            </>;
        case "Specimen": {
            const pairs = Array.from(new Set(word.toUpperCase().replaceAll(" ", "") + alphabet)).slice(0, 8);
            const lines = [alphabet.slice(0,13), alphabet.slice(13), alphabet.slice(0,13).toLowerCase(), alphabet.slice(13).toLowerCase()];
            return <>
                {pairs.map((letter, i) => (
                    <g key={letter} className="proof-pair" style={{ "--slot": i }}>
                        <Line run={outlines(font, letter + letter.toLowerCase())} y={111} height={166} align={-1} />
                    </g>
                ))}
                <Line run={run} y={259} height={65} align={-1} />
                {lines.map((line,i) => <Line key={line} run={outlines(font,line)} y={342+i*33} height={26} align={-1} />)}
            </>;
        }
        case "Rhythm":
            return Array.from({ length: 9 }, (_, i) => (
                <g key={i} className="proof-beat" style={{ "--direction": i % 2 ? 1 : -1, "--row": i }}>
                    <Line run={run} y={44+i*49} width={266} height={40} align={i%2 ? 1 : -1} />
                </g>
            ));
        case "Orbit": {
            const ring = outlines(font, alphabet);
            const radius = 118;
            const circumference = 2 * Math.PI * radius;
            const scale = fit(ring, circumference * .91, 28);
            const gap = (circumference - ring.width * scale) / ring.letters.length;
            const start = ring.letters[0].center;
            return <g transform="translate(180 240) rotate(-18)">
                <g className="proof-ring">
                    {ring.letters.map(({d,center}, i) => {
                        const angle = ((center - start) * scale + i * gap) * 360 / circumference;
                        return <g key={alphabet[i]} transform={`rotate(${angle}) translate(0 ${-radius})`}>
                            <g className="proof-orbit-letter">
                                <path d={d} transform={`scale(${scale}) translate(${-center} 0) ${ring.origin}`} />
                            </g>
                        </g>;
                    })}
                </g>
            </g>;
        }
        case "Contrast":
            return <>
                <defs>
                    <g id={id}>
                        <rect x="-4" y="-4" width="368" height="488" fill="currentColor" />
                        <Line run={outlines(font, initial)} y={147} width={452} height={398} />
                        <Line run={run} y={414} height={80} align={1} />
                    </g>
                    <clipPath id={id+"-mask"}><rect className="proof-mask" x="-4" y="-4" width="368" height="488" /></clipPath>
                </defs>
                <use href={"#"+id} color="white" fill="black" />
                <use href={"#"+id} color="black" fill="white" clipPath={`url(#${id}-mask)`} />
            </>;
    }
}

function followPointer(event, layout) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const svg = event.currentTarget;
    const bounds = svg.getBoundingClientRect();
    const x = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width));
    const y = Math.max(0, Math.min(1, (event.clientY - bounds.top) / bounds.height));
    svg.style.setProperty("--x", x);
    svg.style.setProperty("--y", y);
    if (layout === "Specimen") {
        svg.style.setProperty("--pair", Math.min(7, Math.floor(x * 8)));
    }
    if (layout === "Rhythm") {
        svg.style.setProperty("--focus-row", (y * 480 - 44) / 49);
    }
    if (layout === "Orbit") {
        const dx = event.clientX - bounds.left - bounds.width/2;
        const dy = event.clientY - bounds.top - bounds.height/2;
        const distance = Math.hypot(dx, dy);
        svg.style.setProperty("--orbit-offset", -32 * Math.min(1, distance * 2 / bounds.width) + "px");
        if (distance < 10) return;
        const previous = parseFloat(svg.style.getPropertyValue("--angle")) || 0;
        const delta = Math.atan2(dy,dx) + Math.PI/2 - previous;
        svg.style.setProperty("--angle", previous + Math.atan2(Math.sin(delta),Math.cos(delta)) + "rad");
    }
}

export default function PreviewToolbar({ isExpanded }) {
    const [index, setIndex] = useState(0);
    const [text, setText] = useState(defaultWord);
    const field = useRef(null);
    const font = useMemo(() => {
        if (isExpanded === false) return null;
        try {
            const data = getHydratedExportPayload();
            return data && buildOpenTypeFont(data.hydratedGlyphData, data.glyphKeys, data.guideLines);
        } catch (error) {
            console.error("Unable to build preview font", error);
            return null;
        }
    }, [isExpanded]);
    const layout = layouts[index];
    const word = text.trim() || defaultWord;
    const cycle = delta => setIndex(current => (current + delta + layouts.length) % layouts.length);

    return (
        <section className="export-proof">
            <div className="proof-controls">
                <label htmlFor="proof-word">Preview</label>
                <button aria-label="Previous layout" onClick={() => cycle(-1)}>←</button>
                <span aria-live="polite">{layout}</span>
                <button aria-label="Next layout" onClick={() => cycle(1)}>→</button>
            </div>
            {font ? <svg key={layout+word} className="proof-art" viewBox="0 0 360 480"
                role="img" data-layout={layout} aria-label={layout+" — "+(layout === "Orbit" ? alphabet : word)}
                onPointerEnter={event => followPointer(event, layout)}
                onPointerMove={event => followPointer(event, layout)}
                onPointerCancel={event => event.currentTarget.removeAttribute("style")}
                onPointerLeave={event => event.currentTarget.removeAttribute("style")}
                onClick={() => field.current?.focus()}>
                <Composition font={font} word={word} layout={layout} />
            </svg> : <p>Preview unavailable</p>}
            <div className="proof-footer">
                {layout === "Orbit" ? <span className="proof-alphabet">A–Z</span> : <input ref={field} id="proof-word" aria-label="Sample text" value={text} placeholder={defaultWord} maxLength={14}
                    onFocus={e => e.target.select()}
                    onChange={e => setText(e.target.value.replace(/[^a-zA-Z ]/g, ""))} />}
                <div role="group" aria-label="Preview layouts">
                    {layouts.map((name,i) => <button key={name} title={name} aria-label={name}
                        aria-pressed={index===i} onClick={() => setIndex(i)} />)}
                </div>
            </div>
        </section>
    );
}
