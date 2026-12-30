import { useMemo, useState, useRef } from "react";
import { buildOpenTypeFont } from "../EditorPage/exportGlyphBasePath";
import { getHydratedExportPayload } from "./fontData";
import "./PreviewToolbar.css";

const layouts = [
    { word: "Groove", motion: "slide", width: 330, height: 100 },
    { word: "Wave", motion: "wave", width: 152, height: 32 },
    { word: "Bloom", motion: "flip", width: 334, height: 114 },
    { word: "Motion", motion: "scroll", width: 158, height: 68 },
    { word: "RHYTHM", motion: "slide", width: 224, height: 58 },
    { word: "Offbeat", motion: "flip", width: 206, height: 58 },
];

function offsets(radius) {
    return Array.from({ length: radius * 2 + 1 }, (_, i) => i - radius);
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
        const wave = layout.motion === "wave";
        const scroll = layout.motion === "scroll";
        const pitch = Math.max(26, height + (wave ? 13 : 10));
        const step = width + 18;
        
        const paths = wave ? font.getPaths(word, 0, 0, font.unitsPerEm, options) : [path];
        if (!paths || !Array.isArray(paths)) return null;
        
        return {
            paths: paths.map(p => typeof p.toPathData === 'function' ? p.toPathData(3) : ""),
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

function Proof({ art, motion }) {
    return art.columns.map(col => {
        const reverse = Math.abs(col) % 2;
        const scroll = motion === "scroll";
        const x = 180 + (col + (scroll ? .5 : 0)) * art.step;
        return (
            <g key={col} transform={`translate(${x} 240)`}>
                <g className="proof-column" style={{ "--travel": (reverse ? -1 : 1) * art.pitch + "px" }}>
                    {art.rows.map(row => {
                        const drift = Math.sign(row) * (Math.abs(row) % 2 ? 62 : -32);
                        const y = (row + (scroll && reverse ? .5 : 0)) * art.pitch;
                        return (
                            <g key={row} transform={`translate(0 ${y})`}>
                                <g className="proof-row" style={{ "--drift": drift + "px", "--delay": (row+art.rows.length)*-95 + "ms" }}>
                                    {art.paths.map((d, i) => (
                                        <g key={i} className="proof-letter" style={{
                                            "--phase": ((col*art.paths.length+i)*-.14 + row*-.09) + "s",
                                        }}>
                                            <path d={d} transform={art.transform} />
                                        </g>
                                    ))}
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
                aria-label={word} role="img" onClick={() => field.current.focus()}>
                <Proof art={art} motion={layout.motion} />
            </svg> : <p>Preview unavailable</p>}
        </section>
    );
}
