import { useEffect, useMemo, useRef, useState } from "react";
import { buildPath, getAdjustedGlyphBoundsX } from "../../../engine/project";
import { ACapConfig } from "../../../engine/fonts/default/A_cap";
import { aConfig } from "../../../engine/fonts/default/a";
import { BCapConfig } from "../../../engine/fonts/default/B_cap";
import { bConfig } from "../../../engine/fonts/default/b";
import { CCapConfig } from "../../../engine/fonts/default/C_cap";
import { cConfig } from "../../../engine/fonts/default/c";
import { DCapConfig } from "../../../engine/fonts/default/D_cap";
import { dConfig } from "../../../engine/fonts/default/d";
import { ECapConfig } from "../../../engine/fonts/default/E_cap";
import { eConfig } from "../../../engine/fonts/default/e";
import { FCapConfig } from "../../../engine/fonts/default/F_cap";
import { fConfig } from "../../../engine/fonts/default/f";
import { GCapConfig } from "../../../engine/fonts/default/G_cap";
import { gConfig } from "../../../engine/fonts/default/g";
import { HCapConfig } from "../../../engine/fonts/default/H_cap";
import { hConfig } from "../../../engine/fonts/default/h";
import { ICapConfig } from "../../../engine/fonts/default/I_cap";
import { iConfig } from "../../../engine/fonts/default/i";
import { JCapConfig } from "../../../engine/fonts/default/J_cap";
import { jConfig } from "../../../engine/fonts/default/j";
import { KCapConfig } from "../../../engine/fonts/default/K_cap";
import { kConfig } from "../../../engine/fonts/default/k";
import { LCapConfig } from "../../../engine/fonts/default/L_cap";
import { lConfig } from "../../../engine/fonts/default/l";
import { MCapConfig } from "../../../engine/fonts/default/M_cap";
import { mConfig } from "../../../engine/fonts/default/m";
import { NCapConfig } from "../../../engine/fonts/default/N_cap";
import { nConfig } from "../../../engine/fonts/default/n";
import { OCapConfig } from "../../../engine/fonts/default/O_cap";
import { oConfig } from "../../../engine/fonts/default/o";
import { PCapConfig } from "../../../engine/fonts/default/P_cap";
import { pConfig } from "../../../engine/fonts/default/p";
import { QCapConfig } from "../../../engine/fonts/default/Q_cap";
import { qConfig } from "../../../engine/fonts/default/q";
import { RCapConfig } from "../../../engine/fonts/default/R_cap";
import { rConfig } from "../../../engine/fonts/default/r";
import { SCapConfig } from "../../../engine/fonts/default/S_cap";
import { sConfig } from "../../../engine/fonts/default/s";
import { TCapConfig } from "../../../engine/fonts/default/T_cap";
import { tConfig } from "../../../engine/fonts/default/t";
import { UCapConfig } from "../../../engine/fonts/default/U_cap";
import { uConfig } from "../../../engine/fonts/default/u";
import { VCapConfig } from "../../../engine/fonts/default/V_cap";
import { vConfig } from "../../../engine/fonts/default/v";
import { WCapConfig } from "../../../engine/fonts/default/W_cap";
import { wConfig } from "../../../engine/fonts/default/w";
import { XCapConfig } from "../../../engine/fonts/default/X_cap";
import { xConfig } from "../../../engine/fonts/default/x";
import { YCapConfig } from "../../../engine/fonts/default/Y_cap";
import { yConfig } from "../../../engine/fonts/default/y";
import { ZCapConfig } from "../../../engine/fonts/default/Z_cap";
import { zConfig } from "../../../engine/fonts/default/z";

const GLYPH_CONFIG_BY_KEY = {
    A: ACapConfig,
    B: BCapConfig,
    C: CCapConfig,
    D: DCapConfig,
    E: ECapConfig,
    F: FCapConfig,
    G: GCapConfig,
    H: HCapConfig,
    I: ICapConfig,
    J: JCapConfig,
    K: KCapConfig,
    L: LCapConfig,
    M: MCapConfig,
    N: NCapConfig,
    O: OCapConfig,
    P: PCapConfig,
    Q: QCapConfig,
    R: RCapConfig,
    S: SCapConfig,
    T: TCapConfig,
    U: UCapConfig,
    V: VCapConfig,
    W: WCapConfig,
    X: XCapConfig,
    Y: YCapConfig,
    Z: ZCapConfig,
    a: aConfig,
    b: bConfig,
    c: cConfig,
    d: dConfig,
    e: eConfig,
    f: fConfig,
    g: gConfig,
    h: hConfig,
    i: iConfig,
    j: jConfig,
    k: kConfig,
    l: lConfig,
    m: mConfig,
    n: nConfig,
    o: oConfig,
    p: pConfig,
    q: qConfig,
    r: rConfig,
    s: sConfig,
    t: tConfig,
    u: uConfig,
    v: vConfig,
    w: wConfig,
    x: xConfig,
    y: yConfig,
    z: zConfig,
};

const GLYPH_STATE_STORAGE_KEY = "editor:glyphData:v1";
const GUIDELINES_STORAGE_KEY = "editor:guideLines:v1";

const DEFAULT_GUIDELINES = {
    ascender: 55.5,
    cap_height: 80.5,
    x_height: 131.38,
    baseline: 267.76,
    descender: 332.24,
};

function createDefaultGlyphState() {
    const out = {};
    for (const key of Object.keys(GLYPH_CONFIG_BY_KEY)) {
        const config = GLYPH_CONFIG_BY_KEY[key];
        out[key] = {
            config,
            nodeSize: config.nodes.map((node) => node.default),
            nodeX: config.nodes.map(() => 0),
            nodeY: config.nodes.map(() => 0),
        };
    }
    return out;
}

function readGuidelinesFromStorage() {
    if (typeof window === "undefined") return DEFAULT_GUIDELINES;
    try {
        const raw = window.localStorage.getItem(GUIDELINES_STORAGE_KEY);
        if (!raw) return DEFAULT_GUIDELINES;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") return DEFAULT_GUIDELINES;
        return { ...DEFAULT_GUIDELINES, ...parsed };
    } catch {
        return DEFAULT_GUIDELINES;
    }
}

function readGlyphStateFromStorage() {
    const base = createDefaultGlyphState();
    if (typeof window === "undefined") return base;
    try {
        const raw = window.localStorage.getItem(GLYPH_STATE_STORAGE_KEY);
        if (!raw) return base;
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== "object") return base;
        for (const key of Object.keys(base)) {
            const saved = parsed[key];
            if (!saved || typeof saved !== "object") continue;
            base[key].pointDeltas = saved.pointDeltas;
            const nodeCount = base[key].config.nodes.length;
            if (Array.isArray(saved.nodeSize) && saved.nodeSize.length === nodeCount) {
                base[key].nodeSize = saved.nodeSize;
            }
            if (Array.isArray(saved.nodeX) && saved.nodeX.length === nodeCount) {
                base[key].nodeX = saved.nodeX;
            }
            if (Array.isArray(saved.nodeY) && saved.nodeY.length === nodeCount) {
                base[key].nodeY = saved.nodeY;
            }
        }
    } catch {
        return base;
    }
    return base;
}

function computeNodeCenters(config, nodeX, nodeY, guideLines) {
    const defaultGuideLines = DEFAULT_GUIDELINES;
    return config.nodes.map((node) => {
        const tx = nodeX?.[node.id] ?? 0;
        const ty = nodeY?.[node.id] ?? 0;
        let y = node.pos.y + ty;
        if (node.pos.attach) {
            const r = node.pos.ratio ?? 1;
            if (node.pos.attach === "asc")
                y += guideLines.ascender * r - defaultGuideLines.ascender * r;
            if (node.pos.attach === "cap")
                y += guideLines.cap_height * r - defaultGuideLines.cap_height * r;
            if (node.pos.attach === "xh")
                y += guideLines.x_height * r - defaultGuideLines.x_height * r;
            if (node.pos.attach === "base")
                y += guideLines.baseline * r - defaultGuideLines.baseline * r;
            if (node.pos.attach === "desc")
                y += guideLines.descender * r - defaultGuideLines.descender * r;
        }
        return { id: node.id, x: node.pos.x + tx, y, r: node.r };
    });
}

export default function UserGlyphWord({ text, interactive, linked, weight, saved = false, intro = false }) {
    const [data] = useState(saved ? readGlyphStateFromStorage : createDefaultGlyphState);
    const [guides] = useState(() => saved ? readGuidelinesFromStorage() : DEFAULT_GUIDELINES);
    const [sizes, setSizes] = useState({});
    const drag = useRef(null);
    const animation = useRef(null);
    const [pulse, setPulse] = useState(null);
    useEffect(() => () => cancelAnimationFrame(animation.current), []);

    function preview(event, key, value) {
        if (!intro || drag.current || event.pointerType !== "mouse" ||
            window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        cancelAnimationFrame(animation.current);
        const start = performance.now();
        const target = value > 0.5 ? 0.18 : 1;
        function frame(now) {
            const t = Math.max(0, (now - start) / 1300);
            if (t >= 1) return setPulse(null);
            setPulse({ key, value: value + (target - value) * Math.sin(Math.PI * t) ** 2 });
            animation.current = requestAnimationFrame(frame);
        }
        animation.current = requestAnimationFrame(frame);
    }
    const { runs, width } = useMemo(() => {
        let x = 6;
        const runs = [];
        for (const [i, char] of Array.from(text).entries()) {
            const glyph = data[char];
            if (!glyph) { x += 70; continue; }
            const { config, nodeX, nodeY, pointDeltas } = glyph;
            const keys = config.nodes.map(n => linked ? 'group' : char + n.id);
            const values = glyph.nodeSize.map((v,j) => pulse?.key === keys[j] ? pulse.value : sizes[keys[j]] ?? weight ?? v);
            const args = [config, values, nodeX, nodeY, guides, pointDeltas];
            const { minX, maxX } = getAdjustedGlyphBoundsX(...args);
            runs.push({ i, char, x: x - minX, path: buildPath(...args), keys, values,
                nodes: computeNodeCenters(config, nodeX, nodeY, guides) });
            x += maxX - minX + 12;
        }
        return { runs, width: Math.max(1,x) };
    }, [text, data, guides, linked, sizes, weight, pulse]);

    function resize(key, value) {
        setSizes(prev => ({ ...prev, [key]: Math.max(0, Math.min(1, value)) }));
    }

    // Track outside the circle as its outline shrinks under the pointer.
    useEffect(() => {
        if (!interactive) return;
        function move(event) {
            const start = drag.current;
            if (start?.id !== event.pointerId) return;
            resize(start.key, start.value + (start.y - event.clientY) / 125);
        }
        function finish(event) {
            if (event.pointerId !== drag.current?.id) return;
            if (event.type === "pointerup") move(event);
            drag.current = null;
        }
        window.addEventListener("pointermove", move);
        window.addEventListener("pointerup", finish);
        window.addEventListener("pointercancel", finish);
        return () => {
            window.removeEventListener("pointermove", move);
            window.removeEventListener("pointerup", finish);
            window.removeEventListener("pointercancel", finish);
        };
    }, [interactive]);

    const top = saved ? Math.min(guides.ascender, guides.cap_height) - 12 : 42;
    const bottom = saved ? Math.max(guides.descender, guides.baseline) + 12 : 302;
    return (
        <svg className="sample-word" aria-label={text} viewBox={`0 ${top} ${width} ${bottom-top}`}>
            {runs.map(run => (
                <g key={run.i} transform={`translate(${run.x} 0)`}>
                    <path d={run.path} fill="currentColor" />
                    {(intro || interactive) && run.nodes.map(({ id, x, y, r }) => {
                        const value = run.values[id];
                        const key = run.keys[id];
                        const radius = (value * .88 + .12) * r;
                        if (intro) return (
                            <circle key={id} cx={x} cy={y} r={radius}
                                className="hero-node" aria-hidden="true"
                                style={{ animationDelay: run.i * 75 + 'ms' }}
                                onPointerEnter={e => preview(e, key, weight ?? value)}
                            />
                        );
                        return (
                            <circle key={id} cx={x} cy={y} r={radius}
                                className="demo-node"
                                role="slider" tabIndex={0} aria-label={run.char + ' node ' + (Number(id) + 1)}
                                aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(value*100)}
                                onKeyDown={e => {
                                    if (!['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].includes(e.key)) return;
                                    e.preventDefault();
                                    resize(key, value + (['ArrowUp','ArrowRight'].includes(e.key) ? .05 : -.05));
                                }}
                                onPointerDown={e => {
                                    if (e.button !== 0) return;
                                    e.preventDefault();
                                    cancelAnimationFrame(animation.current);
                                    setPulse(null);
                                    resize(key, value);
                                    drag.current = { key, id: e.pointerId, y: e.clientY, value };
                                }}
                            />
                        );
                    })}
                </g>
            ))}
        </svg>
    );
}
