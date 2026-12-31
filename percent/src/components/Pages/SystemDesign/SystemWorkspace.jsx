import { moveGuideline } from "../../../engine/guidelines";
import ZoomCanvas from "../ZoomCanvas";
import "../../Guidelines.css";
import { useState, useEffect, useCallback, useMemo, useRef, useLayoutEffect } from "react";
import { buildPath, buildNodes, getAdjustedGlyphBoundsX } from "../../../engine/project";
import { NODE_SIZE_GROUPS, applyGroupedNodeSizeChanges } from "../EditorPage/nodeGroups";
import { useLocalStorageJson } from "../../../hooks/useLocalStorageState";

// ─── tunable workspace settings ──────────────────────────────────────────────
const GLYPH_GAP = 40;

const DEFAULT_GUIDELINES = {
    ascender: 55.5,
    cap_height: 80.5,
    x_height: 131.38,
    baseline: 267.76,
    descender: 332.24,
};

const GLYPH_STATE_STORAGE_KEY = "editor:glyphData:v1";
const GUIDELINES_STORAGE_KEY = "editor:guideLines:v1";

// ─── helpers ─────────────────────────────────────────────────────────────────
function hydrateGlyphData(initialConfigs) {
    let saved = null;
    try {
        const raw = window.localStorage.getItem(GLYPH_STATE_STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (parsed && typeof parsed === "object") saved = parsed;
        }
    } catch {
        /* ignore */
    }

    const out = {};
    for (const key in initialConfigs) {
        const cfg = initialConfigs[key];
        const n = cfg.nodes.length;
        const s = saved?.[key];
        out[key] = {
            config: cfg,
            nodeSize:
                Array.isArray(s?.nodeSize) && s.nodeSize.length === n
                    ? s.nodeSize
                    : cfg.nodes.map((nd) => nd.default),
            nodeX:
                Array.isArray(s?.nodeX) && s.nodeX.length === n ? s.nodeX : cfg.nodes.map(() => 0),
            nodeY:
                Array.isArray(s?.nodeY) && s.nodeY.length === n ? s.nodeY : cfg.nodes.map(() => 0),
        };
    }
    return out;
}

/**
 * Resolve which "display group" to use for a given activeMode id and variant index.
 * `selectedVariant` matches the `no` property of the desired group entry.
 */
function resolveDisplayGroup(activeMode, selectedVariant = 0) {
    const matches = NODE_SIZE_GROUPS.filter((g) => g?.id === activeMode);
    if (!matches.length) return null;
    if (matches.length === 1) return matches[0];
    return matches.find((g) => (g.no ?? 0) === selectedVariant) ?? matches[0];
}

/**
 * Build a per-glyph map of the node name to show for the active display group.
 * Returns Map<glyphKey, nodeName | null>.
 */
function buildVisibleNodeNames(group) {
    const map = new Map();
    if (!group) return map;
    for (const m of group.members ?? []) {
        if (m?.glyph && m.nodeName) map.set(m.glyph, m.nodeName);
    }
    return map;
}

// ─── InteractiveGlyph ────────────────────────────────────────────────────────
function InteractiveGlyph({
    glyphKey,
    glyphState,
    xAdjust,
    guideLines,
    setNodeSizeForKey,
    visibleNodeName,
    globalActive,
    setGlobalActive,
    globalIsDragging,
    setGlobalIsDragging,
}) {
    const { config, nodeSize, nodeX, nodeY } = glyphState;

    const localActive = globalActive?.glyphKey === glyphKey ? globalActive.nodeId : null;
    const setLocalActive = useCallback(
        (nodeId) => setGlobalActive(nodeId === null ? null : { glyphKey, nodeId }),
        [glyphKey, setGlobalActive],
    );

    const adjustedPoints = useMemo(
        () =>
            Object.fromEntries(
                Object.entries(config.points ?? {}).map(([k, pt]) => [
                    k,
                    { ...pt, x: pt.x + xAdjust },
                ]),
            ),
        [config.points, xAdjust],
    );

    const adjustedConfigFull = useMemo(
        () => ({ ...config, points: adjustedPoints }),
        [config, adjustedPoints],
    );

    const adjustedConfigFiltered = useMemo(
        () => ({
            ...config,
            points: adjustedPoints,
            nodes: visibleNodeName ? config.nodes.filter((n) => n.name === visibleNodeName) : [],
        }),
        [config, adjustedPoints, visibleNodeName],
    );

    const adjustedNodesX = useMemo(
        () => (nodeX ?? config.nodes.map(() => 0)).map((v) => v + xAdjust),
        [nodeX, config.nodes, xAdjust],
    );

    const d = buildPath(adjustedConfigFull, nodeSize, nodeX, nodeY, guideLines);
    const setNodeSize = useCallback(
        (val) => setNodeSizeForKey(glyphKey)(val),
        [setNodeSizeForKey, glyphKey],
    );

    return (
        <g>
            <path fill="black" stroke="none" d={d} />
            {buildNodes(
                adjustedConfigFiltered,
                nodeSize,
                guideLines,
                adjustedNodesX,
                nodeY,
                setNodeSize,
                localActive,
                setLocalActive,
                globalIsDragging,
                setGlobalIsDragging,
                null,
                null,
            )}
        </g>
    );
}

// ─── SystemWorkspace ─────────────────────────────────────────────────────────
export default function SystemWorkspace({ activeMode, selectedVariant = 0, initialConfigs }) {
    const [zoom, setZoom] = useState(1);
    const [glyphData, setGlyphData] = useState(() => hydrateGlyphData(initialConfigs));
    const [guideLines, setGuideLines] = useLocalStorageJson(
        GUIDELINES_STORAGE_KEY,
        DEFAULT_GUIDELINES,
    );

    // Cross-glyph active / dragging state
    const [globalActive, setGlobalActive] = useState(null); // { glyphKey, nodeId } | null
    const [globalIsDragging, setGlobalIsDragging] = useState(false);

    // Anchor state: during drag, the glyphKey being edited is fixed at anchorXAdjust
    // so surrounding glyphs shift around it instead of the whole group re-centering.
    const [anchorState, setAnchorState] = useState(null); // { glyphKey, xAdjust } | null
    const prevIsDraggingRef = useRef(false);

    const svgRef = useRef(null);
    const [draggingGuideline, setDraggingGuideline] = useState(null);
    const dragOffset = useRef(0);

    // Persist glyph data to localStorage (same key + pattern as Editor)
    useEffect(() => {
        window.localStorage.setItem(GLYPH_STATE_STORAGE_KEY, JSON.stringify(glyphData));
    }, [glyphData]);

    // ─── Node size setter — always propagates to all linked group members ─────
    const setNodeSizeByKey = useCallback(
        (stateKey) => (value) =>
            setGlyphData((prev) => {
                const slice = prev[stateKey];
                if (!slice) return prev;
                const newNodeSize = typeof value === "function" ? value(slice.nodeSize) : value;
                const nextData = { ...prev, [stateKey]: { ...slice, nodeSize: newNodeSize } };
                // Always sync all node groups (no link overrides on this page)
                return applyGroupedNodeSizeChanges(prev, nextData, stateKey, {}, NODE_SIZE_GROUPS);
            }),
        [],
    );

    // ─── Guideline drag ───────────────────────────────────────────────────────
    function clientToSvgY(clientY) {
        if (!svgRef.current) return clientY;
        const pt = svgRef.current.createSVGPoint();
        pt.y = clientY;
        return pt.matrixTransform(svgRef.current.getScreenCTM().inverse()).y;
    }
    const handleGuidelineMouseDown = (key) => (e) => {
        e.preventDefault();
        setDraggingGuideline(key);
        dragOffset.current = clientToSvgY(e.clientY) - guideLines[key];
    };
    const handleSvgMouseMove = (e) => {
        if (!draggingGuideline) return;
        const svgY = clientToSvgY(e.clientY);
        const y = svgY - dragOffset.current;
        setGuideLines((prev) => moveGuideline(prev, draggingGuideline, y));
    };
    const handleSvgMouseUp = () => {
        setDraggingGuideline(null);
    };

    // ─── Resolve active display group + visible node names ───────────────────
    const displayGroup = useMemo(
        () => resolveDisplayGroup(activeMode, selectedVariant),
        [activeMode, selectedVariant],
    );
    const visibleNodeNames = useMemo(() => buildVisibleNodeNames(displayGroup), [displayGroup]);

    const allMembersForMode = useMemo(() => {
        const groups = NODE_SIZE_GROUPS.filter((g) => g?.id === activeMode);
        const seen = new Set();
        const out = [];
        for (const g of groups) {
            for (const m of g?.members ?? []) {
                if (m?.glyph && !seen.has(m.glyph)) {
                    seen.add(m.glyph);
                    out.push(m.glyph);
                }
            }
        }
        return out;
    }, [activeMode]);

    const glyphSlices = useMemo(() => {
        return allMembersForMode.flatMap((key) => {
            const slice = glyphData[key];
            const cfg = initialConfigs[key];
            if (!cfg) return [];
            return [
                {
                    key,
                    config: cfg,
                    nodeSize: slice?.nodeSize ?? cfg.nodes.map((n) => n.default),
                    nodeX: slice?.nodeX ?? cfg.nodes.map(() => 0),
                    nodeY: slice?.nodeY ?? cfg.nodes.map(() => 0),
                },
            ];
        });
    }, [allMembersForMode, glyphData, initialConfigs]);

    // ─── Left-aligned layout (no anchor correction) ───────────────────────────────
    const baseLayout = useMemo(() => {
        if (!glyphSlices.length) return [];

        let cursor = 0;
        const raw = glyphSlices.map((slice) => {
            const { minX, maxX } = getAdjustedGlyphBoundsX(
                slice.config,
                slice.nodeSize,
                slice.nodeX,
                slice.nodeY,
                guideLines,
            );
            const xAdjust = cursor - minX;
            const width = maxX - minX;
            cursor += width + GLYPH_GAP;
            return { ...slice, xAdjust, width };
        });

        return raw;
    }, [glyphSlices, guideLines]);

    // ─── Capture anchor position at drag start, clear on drag end ─────────────
    useLayoutEffect(() => {
        const dragStarted = globalIsDragging && !prevIsDraggingRef.current;
        const dragEnded = !globalIsDragging && prevIsDraggingRef.current;
        prevIsDraggingRef.current = globalIsDragging;

        if (dragStarted) {
            const key = globalActive?.glyphKey;
            const slice = baseLayout.find((s) => s.key === key);
            if (key && slice) {
                setAnchorState({ glyphKey: key, xAdjust: slice.xAdjust });
            }
        } else if (dragEnded) {
            setAnchorState(null);
        }
    }, [globalIsDragging]); // intentionally omitting baseLayout / globalActive so we only fire on drag transition

    // ─── Final layout: apply anchor correction during drag ────────────────────
    const glyphLayout = useMemo(() => {
        if (!globalIsDragging || !anchorState) return baseLayout;

        const anchorSlice = baseLayout.find((s) => s.key === anchorState.glyphKey);
        if (!anchorSlice) return baseLayout;

        // Shift every glyph so the anchor glyph stays at its pre-drag xAdjust
        const shift = anchorState.xAdjust - anchorSlice.xAdjust;
        if (shift === 0) return baseLayout;
        return baseLayout.map((s) => ({ ...s, xAdjust: s.xAdjust + shift }));
    }, [baseLayout, globalIsDragging, anchorState]);

    const contentWidth = baseLayout.reduce((sum, glyph) => sum + glyph.width + GLYPH_GAP, -GLYPH_GAP);
    const vertCenterY = (guideLines.ascender + guideLines.descender) / 2;

    return (
        <ZoomCanvas zoom={zoom} setZoom={setZoom} groupId={activeMode} baseWidth={1120} contentWidth={contentWidth}>
            {({ width, height, left, scale, scroll }) => (
                <svg
                    ref={svgRef}
                    className="w-full h-full block"
                    viewBox={`${left} ${vertCenterY - height / 2} ${width} ${height}`}
                    onMouseMove={handleSvgMouseMove}
                    onMouseUp={handleSvgMouseUp}
                    onMouseLeave={handleSvgMouseUp}
                >
                    {/* Guidelines */}
                    <g stroke="#7020BF" strokeWidth="2">
                        {[
                            { key: "ascender", label: "Ascender" },
                            { key: "cap_height", label: "Cap Height" },
                            { key: "x_height", label: "X Height" },
                            { key: "baseline", label: "Baseline" },
                            { key: "descender", label: "Descender" },
                        ].map(({ key, label }) => (
                            <g
                                key={key}
                                onMouseDown={handleGuidelineMouseDown(key)}
                                cursor="ns-resize"
                                opacity="0.5"
                                data-dragging={draggingGuideline === key || undefined}
                                className="workspace-guide hover:opacity-100 transition-opacity duration-300"
                            >
                                {/* Label sits above the line, left-aligned to the line's left end */}
                                <text
                                    x={left + (scroll + 12) / scale}
                                    y={guideLines[key] - 6 / scale}
                                    fontSize={12 / scale}
                                    fill="#7020BF"
                                    stroke="none"
                                    textAnchor="start"
                                    dominantBaseline="auto"
                                >
                                    {label}
                                </text>
                                <line
                                    x1={left}
                                    y1={guideLines[key]}
                                    x2={left + width}
                                    y2={guideLines[key]}
                                />
                                {/* Wider invisible hit area */}
                                <line
                                    x1={left}
                                    y1={guideLines[key]}
                                    x2={left + width}
                                    y2={guideLines[key]}
                                    stroke="transparent"
                                    strokeWidth="10"
                                />
                            </g>
                        ))}
                    </g>

                    {/* Glyphs */}
                    {glyphLayout.map((slice) => (
                        <InteractiveGlyph
                            key={slice.key}
                            glyphKey={slice.key}
                            glyphState={slice}
                            xAdjust={slice.xAdjust}
                            guideLines={guideLines}
                            setNodeSizeForKey={setNodeSizeByKey}
                            visibleNodeName={visibleNodeNames.get(slice.key) ?? null}
                            globalActive={globalActive}
                            setGlobalActive={setGlobalActive}
                            globalIsDragging={globalIsDragging}
                            setGlobalIsDragging={setGlobalIsDragging}
                        />
                    ))}

                    {/*
                     * Invisible anchor around the leftmost visible node, used as a
                     * stable target for the system tutorial. Spotlight padding on
                     * the step gives extra margin around the highlighted area.
                     */}
                    {(() => {
                        const left = glyphLayout[0];
                        if (!left) return null;
                        const visibleName = visibleNodeNames.get(left.key) ?? null;
                        const candidateNodes = visibleName
                            ? left.config.nodes.filter((n) => n.name === visibleName)
                            : left.config.nodes;
                        if (!candidateNodes?.length) return null;
                        const leftmost = candidateNodes.reduce(
                            (min, n) => (n.pos.x < min.pos.x ? n : min),
                            candidateNodes[0],
                        );
                        const tx = left.nodeX?.[leftmost.id] ?? 0;
                        const ty = left.nodeY?.[leftmost.id] ?? 0;
                        const baseGuides = {
                            ascender: 55.5,
                            cap_height: 80.5,
                            x_height: 131.38,
                            baseline: 267.76,
                            descender: 332.24,
                        };
                        let cy = leftmost.pos.y + ty;
                        if (leftmost.pos.attach) {
                            const ratio = leftmost.pos.ratio ?? 1;
                            const map = {
                                asc: "ascender",
                                cap: "cap_height",
                                xh: "x_height",
                                base: "baseline",
                                desc: "descender",
                            };
                            const key = map[leftmost.pos.attach];
                            if (key) cy += (guideLines[key] - baseGuides[key]) * ratio;
                        }
                        const cx = leftmost.pos.x + tx + left.xAdjust;
                        const r = (leftmost.r ?? 30) + 8;
                        return (
                            <rect
                                data-tutorial-id="system-leftmost-node"
                                x={cx - r}
                                y={cy - r}
                                width={r * 2}
                                height={r * 2}
                                fill="transparent"
                                pointerEvents="none"
                            />
                        );
                    })()}
                </svg>
            )}
        </ZoomCanvas>
    );
}
