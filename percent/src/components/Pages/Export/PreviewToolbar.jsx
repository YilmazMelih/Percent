import { useId, useMemo, useRef, useState } from "react";
import { buildOpenTypeFont } from "../EditorPage/exportGlyphBasePath";
import { getHydratedExportPayload } from "./fontData";
import cargo from "./cargo.jpg";
import warning from "./warning.jpg";
import tote from "./tote.jpg";
import book from "./book.jpg";
import dial from "./dial.jpg";
import neon from "./neon.jpg";
import bankside from "./bankside.jpg";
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
            inkWidth: boxes[i].x2 - boxes[i].x1,
            center: (boxes[i].x1 + boxes[i].x2 - left - right) / 2,
        })),
        offsetX: -(left + right) / 2, offsetY: -(top + bottom) / 2,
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
        case "Editorial": {
            const glyphs = Array.from(word, ch => ch === " " ? null : outlines(font, ch));
            const pitch = Math.min(104, 378 / glyphs.length);
            const scale = Math.min(...glyphs.filter(Boolean).map(g => fit(g, 148, pitch * .79)));
            return glyphs.map((glyph, i) => {
                if (!glyph) return null;
                const offset = (i - (glyphs.length - 1) / 2) * pitch;
                return <g key={i} transform={`translate(180 ${240 + offset})`}>
                    <g className="proof-lead" style={{ "--offset": offset + "px" }}>
                        <path d={glyph.letters[0].d} transform={`scale(${scale}) ${glyph.origin}`} />
                    </g>
                </g>;
            });
        }
        case "Specimen": {
            const pairs = Array.from(new Set(word.toUpperCase().replaceAll(" ", "") + alphabet)).slice(0, 8);
            const grid = Array.from(alphabet, letter => {
                const path = font.getPath(letter + letter.toLowerCase(), 0, 0, font.unitsPerEm, { kerning: false });
                return { letter, path, box: path.getBoundingBox() };
            });
            const cellScale = Math.min(17 / font.unitsPerEm, ...grid.map(({ box }) =>
                Math.min(34 / (box.x2 - box.x1), 25 / (box.y2 - box.y1))));
            return <>
                {pairs.map((letter, i) => (
                    <g key={letter} className="proof-pair" style={{ "--slot": i }}>
                        <Line run={outlines(font, letter + letter.toLowerCase())} y={114} height={180} align={-1} />
                    </g>
                ))}
                <path d="M24 234H336M24 400H336" stroke="currentColor" />
                {grid.map(({ letter, path, box }, i) => (
                    <path key={letter} d={path.toPathData(3)}
                        transform={`translate(${24 + (i % 7) * 46} ${281 + Math.floor(i / 7) * 34}) scale(${cellScale}) translate(${-box.x1} 0)`} />
                ))}
                <Line run={run} y={435} height={36} align={-1} />
            </>;
        }
        case "Rhythm": {
            const widths = [78,108,142,188,242,312];
            return widths.map((width,i) => (
                <g key={i} className="proof-beat" style={{ "--travel": (312-width)+"px", "--row": i }}>
                    <Line run={run} x={24+width/2} y={[42,83,134,201,287,402][i]}
                        width={width} height={width*.32} align={-1} />
                </g>
            ));
        }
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
        svg.style.setProperty("--focus-row", Math.sqrt(y) * 6 - .75);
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

// Coordinates are in the photograph's 600 × 800 reference frame.
// Reuse unprinted fabric beside the lettering, keeping the sign edges intact.
function Bankside({ font, word, original, detail }) {
    const photo = useId();
    const letters = Array.from(word, ch => outlines(font, ch));
    const cap = outlines(font, "H").height;
    const pitch = Math.min(40, 320 / letters.length);
    const scale = Math.min(33 / cap, 49 / Math.max(...letters.map(l => l.width)),
        pitch * .84 / Math.max(...letters.map(l => l.height)));

    return (
        <svg className="proof-art proof-photo" role="img"
            aria-label={original ? "Original Bankside sign" : word + " House in your typeface"}
            viewBox={detail ? "75 181 336 448" : "0 0 600 800"}>
            <image id={photo} href={bankside} width="600" height="800" />
            {!original && <>
                <svg x="220" y="232" width="43" height="316" preserveAspectRatio="none" viewBox="259 232 17 316" overflow="hidden">
                    <use href={"#" + photo} />
                </svg>
                <svg x="210" y="562" width="56" height="35" viewBox="210 600 56 35" overflow="hidden">
                    <use href={"#" + photo} />
                </svg>
                <g fill="#c0daf2" opacity=".94" style={{ filter: "blur(.42px)" }}>
                    {letters.map((letter, i) => {
                        const y = 391 + (i - (letters.length - 1) / 2) * pitch;
                        const x = 243 - (y - 391) * .028;
                        const slope = .36 - (y - 250) * .00053;
                        return <path key={i} d={letter.letters[0].d}
                            transform={`matrix(.9 ${slope} -.028 1 ${x} ${y}) scale(${scale * (1 + (y - 391) * .0004)}) ${letter.origin}`} />;
                    })}
                    <g transform="matrix(1 .17 -.028 1 237 581)">
                        <Line run={outlines(font, "House")} x={0} y={0} width={54} height={13} />
                    </g>
                </g>
            </>}
        </svg>
    );
}

function Dial({ font, word, original, detail }) {
    const words = word.split(/ +/);
    const runs = words.map(text => outlines(font, text));
    // Give longer words more arc length while keeping alternating colours.
    const count = Math.max(6, Math.min(16, 2 * Math.floor(26 / Math.max(...words.map(w => w.length)))));
    const step = 360 / count;
    const radius = 136;
    const arc = radius * step * Math.PI / 180;
    const scale = Math.min(17 / outlines(font, "H").height,
        ...runs.map(run => fit(run, arc * .86, 18)));
    return (
        <svg className="proof-art proof-photo" role="img" aria-label={original ? "Original dial" : word + " on a dial"}
            viewBox={detail ? "132 314 336 448" : "0 0 600 800"}
            onPointerMove={event => {
                const bounds = event.currentTarget.getBoundingClientRect();
                event.currentTarget.style.setProperty("--turn", ((event.clientX - bounds.left) / bounds.width - .5) * 180 + "deg");
            }}
            onPointerLeave={event => event.currentTarget.style.removeProperty("--turn")}>
            <image href={dial} width="600" height="800" />
            {!original && <g transform="translate(300.5 538.5)">
                <g className="proof-dial">
                    <circle r={radius} fill="none" stroke="#ffefe0" strokeWidth="28" transform="scale(1 1.021)" />
                    {Array.from({ length: count }, (_, i) => {
                        const run = runs[i % runs.length];
                        return <g key={i} transform={`rotate(${step * i})`}>
                            {i % 2 === 1 && <circle r={radius} fill="none" stroke="#e61934" strokeWidth="28"
                                transform={`rotate(${-step*i}) scale(1 1.021) rotate(${step*i -90 - step / 2})`} strokeDasharray={`${arc} 1000`} />}
                            <g fill={i % 2 ? "#fff5e6" : "#db233a"}>
                                {run.letters.map(({d, center}, j) =>
                                    <path key={j} d={d} transform={`rotate(${center * scale / radius * 180 / Math.PI}) translate(0 -136) scale(${scale}) translate(${-center} 0) ${run.origin}`} />
                                )}
                            </g>
                        </g>;
                    })}
                </g>
            </g>}
        </svg>
    );
}

// Sample the ink at LED centres so even the edges use whole round bulbs.
function neonBulbs(font, word) {
    const lines = word.split(/ +/).map(text => outlines(font, text));
    const scale = Math.min(...lines.map(run => fit(run, 275, lines.length === 1 ? 145 : 94)));
    const spacing = Math.max(...lines.map(run => run.height)) * scale + 23;
    const canvas = document.createElement("canvas");
    canvas.width = 480;
    canvas.height = 380;
    const ctx = canvas.getContext("2d");
    lines.forEach((run, i) => {
        ctx.setTransform(scale, 0, 0, scale, 303, 234 + (i - (lines.length - 1) / 2) * spacing);
        ctx.translate(run.offsetX, run.offsetY);
        for (const { d } of run.letters) {
            ctx.fill(new Path2D(d));
        }
    });
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
    const bulbs = [];
    for (let y = 101; y < 372; y += 4.8) {
        for (let x = 140; x < 466; x += 4.8) {
            if (pixels[4 * (Math.floor(y) * canvas.width + Math.floor(x)) + 3] > 96) {
                bulbs.push([x, y]);
            }
        }
    }
    return bulbs;
}

function Neon({ font, word, original, detail }) {
    const id = useId();
    const bulbs = useMemo(() => neonBulbs(font, word), [font, word]);
    return (
        <svg className="proof-art proof-photo" role="img" aria-label={original ? "Original lightbox" : word + " in green LEDs"}
            viewBox={detail ? "39 0 522 696" : "0 0 600 800"}
            onPointerMove={event => {
                const bounds = event.currentTarget.getBoundingClientRect();
                event.currentTarget.style.setProperty("--glow", 1 - .75 * (event.clientY - bounds.top) / bounds.height);
            }}
            onPointerLeave={event => event.currentTarget.style.removeProperty("--glow")}>
            <image id={id} href={neon} width="600" height="800" />
            {!original && <>
                <defs>
                    <radialGradient id={id+"bulb"}>
                        <stop offset=".36" stopColor="#f5fffc" />
                        <stop offset=".72" stopColor="#55ffc0" />
                        <stop offset="1" stopColor="#00e783" />
                    </radialGradient>
                    <g id={id+"lights"}>
                        {bulbs.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="1.74" />)}
                    </g>
                    <linearGradient id={id+"shade"}>
                        <stop stopColor="#425100" stopOpacity=".3" />
                        <stop offset="1" stopColor="#001b0a" stopOpacity=".55" />
                    </linearGradient>
                </defs>
                {/* Mirror unlit sections of the same panel across the old message. */}
                {Array.from({length: 6}, (_, i) =>
                    <g key={i} transform={`translate(${170 + 45*i + (i%2 ? 46 : 0)} 0) scale(${i%2 ? -1 : 1} 1)`}>
                        <svg y="111" width="46" height="249" viewBox="142 111 30 249" preserveAspectRatio="none" overflow="hidden">
                            <use href={"#" + id} />
                        </svg>
                    </g>
                )}
                <rect x="170" y="111" width="271" height="249" fill={`url(#${id}shade)`} />
                <g className="proof-glow" fill="#00ff89">
                    <use href={"#"+id+"lights"} style={{filter:"blur(1.65px)"}} />
                    <use href={"#"+id+"lights"} style={{filter:"blur(6px)"}} />
                </g>
                <use href={"#"+id+"lights"} fill={`url(#${id}bulb)`} />
            </>}
        </svg>
    );
}

function Tote({ font, word, original, detail }) {
    const id = useId();
    const [first, second, caption] = word.split("\n").map(line => line.trim());
    const titles = [first, second].map(line => line ? outlines(font, line) : null);
    const scale = Math.min(...titles.filter(Boolean).map(run => fit(run, 267, 119)));
    return (
        <svg className="proof-art proof-photo" role="img" aria-label={original ? "Original paper bag" : word + " printed on kraft paper"}
            viewBox={detail ? "27 36 648 864" : "0 0 675 900"}>
            <image id={id} href={tote} width="675" height="900" />
            {!original && <>
                <defs>
                    {/* Feather clean paper from the right side, keeping the handles and hand. */}
                    <mask id={id+"paper"} maskUnits="userSpaceOnUse" x="12" y="292" width="663" height="390">
                        <path d="M49 312L300 317L320 375L320 600L27 600L31 454L46 448Z"
                            fill="white" style={{filter:"blur(3px)"}} />
                        <rect x="25" y="604" width="649" height="63" fill="white" style={{filter:"blur(2px)"}} />
                    </mask>
                    <linearGradient id={id+"fold"} x1="0" x2=".12" y1="0" y2="1">
                        <stop stopColor="#412313" stopOpacity=".4" />
                        <stop offset=".23" stopColor="#563019" stopOpacity=".19" />
                        <stop offset=".26" stopColor="#ffe3b6" stopOpacity=".1" />
                        <stop offset="1" stopColor="#774126" stopOpacity=".1" />
                    </linearGradient>
                </defs>
                <g mask={`url(#${id}paper)`}>
                    <g transform="translate(663 0) scale(-1 1)">
                        <svg x="335" y="304" width="307" height="300" viewBox="330 380 307 218" preserveAspectRatio="none" overflow="hidden">
                            <use href={"#"+id} />
                        </svg>
                    </g>
                    <rect x="24" y="305" width="300" height="296" fill={`url(#${id}fold)`} />
                    <svg x="21" y="600" width="311" height="70" viewBox="330 521 311 70" overflow="hidden">
                        <use href={"#"+id} />
                    </svg>
                    <svg x="329" y="600" width="346" height="70" viewBox="322 521 346 70" overflow="hidden">
                        <use href={"#"+id} />
                    </svg>
                </g>
                <g fill="#111016" opacity=".94" style={{mixBlendMode:"multiply", filter:"blur(.48px)"}}>
                    {titles.map((run, i) => run && <g key={i} transform={`translate(${i ? 40 : 53} ${i ? 523 : 380}) rotate(.8) translate(${run.width * scale / 2} 0) scale(${scale}) ${run.origin}`}>
                        {run.letters.map(({d}, j) => <path key={j} d={d} />)}
                    </g>)}
                    {caption && <g transform="translate(352 637) rotate(.65)">
                        <PrintRow font={font} text={caption} y={0} width={625} height={45} />
                    </g>}
                </g>
            </>}
        </svg>
    );
}

// Each row has its own ink bounds and tracking. The book's rules and imprint
// stay in the photograph. Values are measured on the 675 x 900 reference.
function PrintRow({ font, text, y, width, height, gap = 0, shadow = false, compact = false }) {
    const run = outlines(font, text);
    const count = run.letters.length - 1;
    const spacing = Math.min(gap, width * .35 / Math.max(1, count));
    // Keep a narrow, even gap between the wide headline letters.
    const inkWidth = compact ? run.letters.reduce((sum, l) => sum + l.inkWidth, 0) : run.width;
    const scale = Math.min((width - spacing * count) / inkWidth, height / run.height);
    let left = -inkWidth / 2;
    const ink = [];
    for (const [i, {d, center, inkWidth: w}] of run.letters.entries()) {
        const offset = compact ? (left + w / 2 - center) * scale : 0;
        left += w;
        ink.push(<path key={i} d={d} transform={`translate(${offset + (i - count/2) * spacing} 0) scale(${scale}) ${run.origin}`} />);
    }
    return (
        <g transform={`translate(0 ${y})`}>
            {shadow ? <>
                <g transform="translate(10 10)" fill="#872e0c">{ink}</g>
                <g fill="#dfcbb0" stroke="#68270e" strokeWidth={1.2/scale}>{ink}</g>
            </> : ink}
        </g>
    );
}

function Book({ font, word, original, detail }) {
    const id = useId();
    const [title, emphasis = "FOOL"] = word.split(" ");
    return (
        <svg className="proof-art proof-photo" role="img" aria-label={original ? "Original book cover" : title + " book cover with " + emphasis}
            viewBox={detail ? "37 76 600 800" : "0 0 675 900"}>
            <image id={id} href={book} width="675" height="900" />
            {!original && <>
                <defs>
                    <clipPath id={id+"paper"}>
                        <path d="M127 224L552 233L552 377L127 368Z M130 385L545 395L539 713L130 702Z" />
                    </clipPath>
                    <linearGradient id={id+"shade"} x1="0" y1="0" x2="0" y2="1">
                        <stop stopColor="#6e594b" stopOpacity=".04" />
                        <stop offset=".55" stopColor="#6a5139" stopOpacity=".21" />
                        <stop offset="1" stopColor="#eddbb6" stopOpacity=".12" />
                    </linearGradient>
                </defs>
                <g clipPath={`url(#${id}paper)`}>
                    {Array.from({length: 9}, (_, i) => (
                        <g key={i} transform={`translate(0 ${224 + i * 55 + (i % 2 ? 0 : 56)}) scale(1 ${i % 2 ? 1 : -1})`}>
                            <svg width="675" height="56" viewBox="0 171 675 56" overflow="hidden">
                                <use href={"#"+id} />
                            </svg>
                        </g>
                    ))}
                    <rect x="125" y="220" width="431" height="495" fill={`url(#${id}shade)`} />
                </g>
                <g transform="translate(338 250) rotate(1.26)" fill="#171215" style={{mixBlendMode:"multiply"}} opacity=".94">
                    <PrintRow font={font} text="JONATHAN SWIFT" y={0} width={403} height={21} gap={9} />
                    <PrintRow font={font} text="A TALE OF A" y={38} width={115} height={12} gap={.7} />
                    <PrintRow font={font} text={title} y={86} width={398} height={55} gap={7} compact />
                    <PrintRow font={font} text="It is a fatal MISCARRIAGE" y={157} width={214} height={13} gap={1} />
                    <PrintRow font={font} text="SO ILL TO ORDER AFFAIRS" y={190} width={361} height={32} />
                    <PrintRow font={font} text="as to pass for a" y={229} width={203} height={15} gap={2} />
                    <PrintRow font={font} text={emphasis} y={281} width={375} height={64} gap={10} compact shadow />
                    <PrintRow font={font} text="IN ONE COMPANY" y={346} width={239} height={16} gap={3} />
                    <PrintRow font={font} text="when in another you might be treated as a" y={374} width={289} height={13} />
                    <PrintRow font={font} text="PHILOSOPHER" y={416} width={364} height={54} />
                </g>
            </>}
        </svg>
    );
}

// The weathering runs over the printed letters as well as the metal beneath.
function Cargo({ font, word, original, detail }) {
    const id = useId();
    return (
        <svg className="proof-art proof-photo" role="img" aria-label={original ? "Original freight car" : word + " on a freight car"}
            viewBox={detail ? "42 62 567 756" : "0 0 675 900"}>
            <image id={id} href={cargo} width="675" height="900" />
            {!original && <>
                <defs>
                    <linearGradient id={id+"blue"}>
                        <stop stopColor="#263c68" />
                        <stop offset=".32" stopColor="#344971" />
                        <stop offset=".65" stopColor="#22375f" />
                        <stop offset=".9" stopColor="#394e71" />
                        <stop offset="1" stopColor="#223354" />
                    </linearGradient>
                    <filter id={id+"wear"} x="0" y="0" width="100%" height="100%">
                        <feTurbulence type="fractalNoise" baseFrequency=".46 .045" numOctaves="3" />
                        <feColorMatrix type="saturate" values="0" />
                    </filter>
                </defs>
                <g transform="translate(372 424) rotate(.23)">
                    <rect x="-174" y="-41" width="343" height="81" fill={`url(#${id}blue)`} />
                    <g fill="#e6e2ca" style={{filter:"blur(.42px)"}}>
                        <PrintRow font={font} text={word} y={0} width={336} height={79} />
                    </g>
                    <rect x="-174" y="-41" width="343" height="81" filter={`url(#${id}wear)`} opacity=".32" />
                    {[-103, 95].map(x => <g key={x} transform={`translate(${x} -41)`}>
                        <rect x="-4" width="9" height="81" fill="#111a24" opacity=".24" />
                        <rect width="1.4" height="81" fill="#f6e5c5" opacity=".28" />
                    </g>)}
                </g>
            </>}
        </svg>
    );
}

function Warning({ font, word, original, detail }) {
    const id = useId();
    const lines = word.split("\n");
    const rows = [
        [60, 34, -6.2],
        [101, 25, -5.5],
        [136, 20, -4.9],
        [169, 23, -4.3],
    ];
    return (
        <svg className="proof-art proof-photo" role="img" aria-label={original ? "Original riverside sign" : word + " on a riverside sign"}
            viewBox={detail ? "160 0 495 660" : "0 0 675 900"}>
            <image id={id} href={warning} width="675" height="900" />
            {!original && <>
                <defs>
                    <linearGradient id={id+"green"} x2=".9" y2=".5">
                        <stop stopColor="#145948" />
                        <stop offset=".48" stopColor="#075740" />
                        <stop offset="1" stopColor="#005740" />
                    </linearGradient>
                    <clipPath id={id+"bolt"}><circle cx="462.4" cy="41.5" r="5.2" /></clipPath>
                </defs>
                {/* Leave the fastener, sticker and original numeric identifier intact. */}
                <path d="M395 42L522 24Q531 23 532 33L528 178L395 190Z" fill={`url(#${id}green)`} />
                <g fill="#fffbed" style={{filter:"blur(.32px)"}}>
                    {rows.map(([y, height, angle], i) => lines[i]?.trim() &&
                        <g key={y} transform={`translate(${463 - (y-55)*.012} ${y}) rotate(${angle})`}>
                            <PrintRow font={font} text={lines[i].trim()} y={0} width={128} height={height} />
                        </g>
                    )}
                </g>
                <g clipPath={`url(#${id}bolt)`}><use href={"#"+id} /></g>
            </>}
        </svg>
    );
}

const scenes = [
    { name: "Cargo", sample: "cargo", Art: Cargo },
    { name: "Warning", sample: "WARNING\nWET WEATHER\nSEWERAGE DISCHARGE\nMWRA OUTFALL", Art: Warning },
    { name: "Bankside", sample: "Bankside", Art: Bankside },
    { name: "Dial", sample: "PET MEAT", Art: Dial },
    { name: "Neon", sample: "ALIEN PROBE", Art: Neon },
    { name: "Tote", sample: "THE\nMET\nCOMME des GARCONS", Art: Tote },
    { name: "Book", sample: "TUB FOOL", Art: Book },
];

export default function PreviewToolbar({ isExpanded }) {
    const [index, setIndex] = useState(0);
    const [text, setText] = useState(defaultWord);
    const [inUse, setInUse] = useState(false);
    const [sceneIndex, setSceneIndex] = useState(0);
    const [samples, setSamples] = useState({});
    const [original, setOriginal] = useState(false);
    const [views, setViews] = useState({});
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
    const { Art, sample, name } = scenes[sceneIndex];
    const currentSample = samples[name] ?? sample;
    const lineCount = sample.split("\n").length;
    const multiline = inUse && lineCount > 1;
    const detail = views[sceneIndex] ?? (Art === Warning || Art === Bankside || Art === Dial);
    const updateSample = value => {
        setOriginal(false);
        setSamples(prev => ({ ...prev, [name]: value }));
    };
    const options = inUse ? scenes.map(scene => scene.name) : layouts;
    const selected = inUse ? sceneIndex : index;
    const layout = options[selected];
    const select = i => {
        setOriginal(false);
        if (inUse) setSceneIndex(i);
        else setIndex(i);
    };
    const word = text.trim() || defaultWord;
    const cycle = delta => select((selected + delta + options.length) % options.length);

    return (
        <section className={multiline ? "export-proof proof-multiline" : "export-proof"}>
            <div className="proof-controls">
                <div className="proof-sections" role="group" aria-label="Preview">
                    {["Type", "In Use"].map((name, i) => <button key={name} aria-pressed={inUse === Boolean(i)}
                        onClick={() => { setInUse(Boolean(i)); setOriginal(false); }}>{name}</button>)}
                </div>
                <button aria-label="Previous layout" onClick={() => cycle(-1)}>←</button>
                <span aria-live="polite">{layout}</span>
                <button aria-label="Next layout" onClick={() => cycle(1)}>→</button>
            </div>
            {font ? inUse ? <Art font={font} word={multiline ? currentSample : currentSample.trim() || sample} original={original} detail={detail} /> : <svg key={layout+word} className="proof-art" viewBox="0 0 360 480"
                role="img" data-layout={layout} aria-label={layout+" — "+(layout === "Orbit" ? alphabet : word)}
                onPointerEnter={event => followPointer(event, layout)}
                onPointerMove={event => followPointer(event, layout)}
                onPointerCancel={event => event.currentTarget.removeAttribute("style")}
                onPointerLeave={event => event.currentTarget.removeAttribute("style")}
                onClick={() => field.current?.focus()}>
                <Composition font={font} word={word} layout={layout} />
            </svg> : <p>Preview unavailable</p>}
            <div className="proof-footer">
                {multiline ? <textarea id="proof-word" rows={lineCount} wrap="off" aria-label={`${layout} text, ${lineCount} lines`}
                    value={currentSample} spellCheck={false}
                    onChange={e => {
                        const lines = e.target.value.replace(/[^a-zA-Z \n]/g, "").split("\n");
                        if (lines.length <= lineCount) updateSample(lines.join("\n"));
                    }} />
                    : inUse ? <input id="proof-word" aria-label={Art === Book ? "Book title and emphasis" : "Sign text"} value={currentSample} placeholder={sample}
                    maxLength={Art === Bankside ? 12 : 19} onFocus={e => e.target.select()}
                    onChange={e => {
                        const value = e.target.value.replace(/[^a-zA-Z ]/g, "");
                        const clean = Art === Cargo ? value : Art === Bankside ? value.replaceAll(" ", "")
                            : value.trimStart().replace(/ +/g, " ").replace(/^(\S+ )(.+)$/, (_, first, rest) => first + rest.replaceAll(" ", ""));
                        updateSample(clean);
                    }} />
                    : layout === "Orbit" ? <span className="proof-alphabet">A–Z</span> : <input ref={field} id="proof-word" aria-label="Sample text" value={text} placeholder={defaultWord} maxLength={14}
                    onFocus={e => e.target.select()}
                    onChange={e => setText(e.target.value.replace(/[^a-zA-Z ]/g, ""))} />}
                <div role="group" aria-label="Preview layouts">
                    {options.map((name,i) => <button key={name} title={name} aria-label={name}
                        aria-pressed={selected===i} onClick={() => select(i)} />)}
                </div>
            </div>
            {inUse && <div className="proof-photo-actions">
                <button type="button" onClick={() => setViews(prev => ({ ...prev, [sceneIndex]: !detail }))}>{detail ? "Full photo" : "Close-up"}</button>
                <button type="button" className={original ? "active" : ""}
                    onClick={() => setOriginal(!original)}>{original ? "Your type" : "Original"}</button>
            </div>}
        </section>
    );
}
