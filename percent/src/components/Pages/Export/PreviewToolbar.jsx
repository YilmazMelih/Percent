import { useMemo, useState, useRef } from "react";
import { buildOpenTypeFont } from "../EditorPage/exportGlyphBasePath";
import { getHydratedExportPayload } from "./fontData";
import "./PreviewToolbar.css";

const layouts = [
    { word: "Groove", motion: "slide", width: 330, height: 100 },
    { word: "wave", motion: "wave", width: 108, height: 28 },
    { word: "Scale", motion: "scale", width: 294, height: 92 },
    { word: "Solo", motion: "solo", width: 212, height: 82 },
    { word: "Orbit", motion: "orbit", width: 168, height: 44 },
    { word: "Folio", motion: "folio", width: 168, height: 52 },
    { word: "Slant", motion: "slant", width: 328, height: 90 },
    { word: "Offset", motion: "offset", width: 284, height: 92 },
    { word: "Mirror", motion: "mirror", width: 316, height: 92 },
    { word: "Bloom", motion: "flip", width: 334, height: 114 },
    { word: "Motion", motion: "scroll", width: 158, height: 68 },
    { word: "RHYTHM", motion: "slide", width: 224, height: 58 },
    { word: "Offbeat", motion: "flip", width: 206, height: 58 },
];

function offsets(radius) {
    return Array.from({ length: radius * 2 + 1 }, (_, i) => i - radius);
}

function initialOutline(font, letter) {
    const glyph = font.getPath(letter, 0, 0, font.unitsPerEm);
    const { x1, x2, y1, y2 } = glyph.getBoundingBox();
    const scale = Math.min(430 / (x2 - x1), 365 / (y2 - y1));
    return {
        d: glyph.toPathData(3),
        transform: `scale(${scale}) translate(${-(x1+x2)/2} ${-(y1+y2)/2})`,
    };
}

function getOutlines(font, word, layout) {
    if (!font || !word) return null;
    const options = { kerning: false };
    try {
        const path = font.getPath(word, 0, 0, font.unitsPerEm, options);
        if (!path || typeof path.getBoundingBox !== 'function') return null;
        
        const { x1, x2, y1, y2 } = path.getBoundingBox();
        if (x2 <= x1 || y2 <= y1) return null;
        
        const scale = Math.min(layout.width / (x2 - x1), layout.height / (y2 - y1));
        const width = (x2 - x1) * scale;
        const height = (y2 - y1) * scale;
        const scroll = layout.motion === "scroll";
        const pitch = Math.max(26, height + (layout.motion === "mirror" ? 18 : 10));
        const step = width + 18;

        return {
            d: path.toPathData(3),
            initial: layout.motion === "folio" ? initialOutline(font, word[0]) : null,
            orbit: layout.motion === "orbit" ? font.getPaths(word, 0, 0, font.unitsPerEm, options)
                .filter(glyph => glyph.commands.length)
                .map(glyph => {
                    const box = glyph.getBoundingBox();
                    const center = (box.x1 + box.x2) / 2;
                    return {
                        d: glyph.toPathData(3),
                        angle: (center - (x1 + x2) / 2) * scale * 180 / (140 * Math.PI),
                        transform: `scale(${scale}) translate(${-center} ${-(y1+y2)/2})`,
                    };
                }) : null,
            letters: layout.motion === "solo"
                ? font.getPaths(word, 0, 0, font.unitsPerEm, options)
                    .filter(glyph => glyph.commands.length)
                    .map(glyph => glyph.toPathData(3))
                : null,
            width, height,
            transform: `scale(${scale}) translate(${-(x1+x2)/2} ${-(y1+y2)/2})`,
            step, pitch,
            rows: offsets(Math.ceil(240 / pitch) + (scroll ? 2 : 0)),
            columns: offsets(Math.ceil(250 / step)),
        };
    } catch (e) {
        console.error("PreviewToolbar: getOutlines failed", e);
        return null;
    }
}

function WaveProof({ art }) {
    const pitch = art.height + 15;
    return offsets(Math.ceil(250 / pitch)).map(row => (
        <g key={row} transform={`translate(180 ${240 + row * pitch})`}>
            {[-1, 0, 1].map(col => (
                <g key={col} transform={`translate(${col * 120} 0)`}>
                    <g className="proof-word" style={{ "--phase": -(3 + col / 3 + row * .12) + "s" }}>
                        <path d={art.d} transform={art.transform} />
                    </g>
                </g>
            ))}
        </g>
    ));
}

function followPointer(event, motion) {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const svg = event.currentTarget;
    const bounds = svg.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width;
    if (motion !== "scroll" && motion !== "orbit") {
        svg.style.setProperty("--position", Math.max(0, Math.min(1, x)));
        return;
    }
    const y = (event.clientY - bounds.top) / bounds.height * 2 - 1;
    if (motion === "orbit") {
        const dx = x - .5;
        const dy = y * bounds.height / (2 * bounds.width);
        const distance = Math.hypot(dx, dy);
        if (distance > .03) {
            const previous = parseFloat(svg.style.getPropertyValue("--angle")) || 0;
            const delta = Math.atan2(dy, dx) + Math.PI / 2 - previous;
            const angle = previous + Math.atan2(Math.sin(delta), Math.cos(delta));
            svg.style.setProperty("--angle", angle + "rad");
        }
        svg.style.setProperty("--radius", .66 + Math.min(distance * .8, .34));
        return;
    }
    svg.style.setProperty("--left-shift", y * (1.45 - x));
    svg.style.setProperty("--right-shift", -y * (.45 + x));
}

function resetMotion(event) {
    event.currentTarget.style.removeProperty("--radius");
    event.currentTarget.style.removeProperty("--position");
    event.currentTarget.style.removeProperty("--left-shift");
    event.currentTarget.style.removeProperty("--right-shift");
}

function Proof({ art, motion }) {
    if (motion === "folio") {
        return <>
            <svg width="360" height="368" overflow="hidden">
                <g transform="translate(180 160)">
                    <g className="proof-initial">
                        <path d={art.initial.d} transform={art.initial.transform} />
                    </g>
                </g>
            </svg>
            <path d={art.d} transform={`translate(${334-art.width/2} 430) ${art.transform}`} />
        </>;
    }
    if (motion === "slant") {
        return <g transform="translate(180 240) rotate(-32)">
            {[-2,-1,0,1,2].map(row => (
                <g key={row} transform={`translate(0 ${row * (art.height + 10)})`}>
                    <g className="proof-band" style={{ "--direction": row % 2 ? -1 : 1 }}>
                        {[-1,0,1].map(col => (
                            <path key={col} d={art.d} className={row ? "proof-outline" : undefined}
                                transform={`translate(${col * art.step} 0) ${art.transform}`} />
                        ))}
                    </g>
                </g>
            ))}
        </g>;
    }
    if (motion === "offset") {
        return [-1,0,1].map(row => (
            <g key={row} transform={`translate(0 ${240 + row * (art.height + 28)})`}>
                {row === 0 ? <path d={art.d} transform={`translate(180 0) ${art.transform}`} /> : [-1,1].map(half => (
                    <svg key={half} y={half < 0 ? -46 : 0} width="360" height="46" overflow="hidden">
                        <g transform={`translate(180 ${half < 0 ? 46 : 0})`}>
                            <g className="proof-slice" style={{ "--direction": half * row }}>
                                <path d={art.d} transform={art.transform} />
                            </g>
                        </g>
                    </svg>
                ))}
            </g>
        ));
    }
    if (motion === "orbit") {
        return <g transform="translate(180 240)">
            <g className="proof-orbit">
                {[0, 90, 180, 270].map(angle => (
                    <g key={angle} transform={`rotate(${angle})`}>
                        {art.orbit.map((glyph, i) => (
                            <path key={i} d={glyph.d}
                                transform={`rotate(${glyph.angle}) translate(0 -140) ${glyph.transform}`} />
                        ))}
                    </g>
                ))}
            </g>
            <g className="proof-core"><path d={art.d} transform={art.transform} /></g>
        </g>;
    }
    if (motion === "solo") {
        return <g transform="translate(180 240)">
            {art.letters.map((d, i) => (
                <g key={i} className="proof-jump" style={{ "--delay": i * 115 + "ms" }}>
                    <path d={d} transform={art.transform} />
                </g>
            ))}
        </g>;
    }
    if (motion === "scale") {
        return [148, 240, 332].map((y, i) => (
            <g key={y} transform={`translate(33 ${y})`}>
                <g className="proof-size">
                    <path d={art.d} transform={`translate(${art.width / 2} 0) ${art.transform}`} />
                </g>
            </g>
        ));
    }
    if (motion === "wave") return <WaveProof art={art} />;
    return art.columns.map(col => {
        const reverse = Math.abs(col) % 2;
        const scroll = motion === "scroll";
        const x = 180 + (col + (scroll ? .5 : 0)) * art.step;
        return (
            <g key={col} transform={`translate(${x} 240)`}>
                <g className="proof-column" style={scroll ? { "--pitch": art.pitch + "px", "--shift": reverse ? "var(--left-shift, 0)" : "var(--right-shift, 0)" } : undefined}>
                    {art.rows.map(row => {
                        const drift = Math.sign(row) * (Math.abs(row) % 2 ? 62 : -32);
                        const y = (row + (scroll && reverse ? .5 : 0)) * art.pitch;
                        return (
                            <g key={row} transform={`translate(0 ${y})`}>
                                <g className="proof-row" style={{ "--drift": drift + "px", "--delay": (row+art.rows.length)*-95 + "ms" }}>
                                    <path d={art.d} transform={art.transform} />
                                </g>
                            </g>
                        );
                    })}
                </g>
            </g>
        );
    });
}

export default function PreviewToolbar({ isExpanded }) {
    const [index, setIndex] = useState(0);
    const [samples, setSamples] = useState(() => layouts.map(layout => layout.word));
    const field = useRef(null);
    const font = useMemo(() => {
        try {
            const data = getHydratedExportPayload();
            if (!data) return null;
            return buildOpenTypeFont(data.hydratedGlyphData, data.glyphKeys, data.guideLines);
        } catch (e) {
            console.error("PreviewToolbar: Failed to build font", e);
            return null;
        }
    }, [isExpanded]); // Update font when the panel expands to ensure fresh data
    const layout = layouts[index];
    const word = samples[index].trim() || layout.word;
    const art = useMemo(() => font && getOutlines(font, word, layout), [font, word, layout]);
    const tracksPointer = ["scroll", "scale", "orbit", "folio", "slant", "offset"].includes(layout.motion);
    const cycle = delta => setIndex(current => (current + delta + layouts.length) % layouts.length);

    return (
        <section className="export-proof">
            <div className="proof-controls">
                <label htmlFor="proof-word">Preview</label>
                <button aria-label="Previous word" onClick={() => cycle(-1)}>←</button>
                <input ref={field} id="proof-word" value={samples[index]} placeholder={layout.word} maxLength={14}
                    onFocus={e => e.target.select()}
                    onChange={e => {
                        const value = e.target.value.replace(/[^a-zA-Z ]/g, "");
                        setSamples(prev => prev.map((sample, i) => i === index ? value : sample));
                    }} />
                <button aria-label="Next word" onClick={() => cycle(1)}>→</button>
            </div>
            {art ? <svg key={index} className="proof-art" data-motion={layout.motion} viewBox="0 0 360 480"
                onPointerMove={tracksPointer ? e => followPointer(e, layout.motion) : undefined}
                onPointerLeave={tracksPointer ? resetMotion : undefined}
                onPointerCancel={tracksPointer ? resetMotion : undefined}
                aria-label={word} role="img" onClick={() => field.current.focus()}>
                <Proof art={art} motion={layout.motion} />
            </svg> : <p>Preview unavailable</p>}
        </section>
    );
}
