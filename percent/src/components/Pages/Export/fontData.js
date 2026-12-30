import { GLYPH_CONFIGS as initialConfigs } from "../../../engine/fonts/glyphConfigs";

const GLYPH_STATE_STORAGE_KEY = "editor:glyphData:v1";
const GUIDELINES_STORAGE_KEY = "editor:guideLines:v1";
const DEFAULT_GUIDELINES = {
    ascender: 55.5,
    cap_height: 80.5,
    x_height: 131.38,
    baseline: 267.76,
    descender: 332.24,
};

export function getHydratedExportPayload() {
    let glyphData = {};
    let guideLines = DEFAULT_GUIDELINES;
    try {
        const rawGlyphData = window.localStorage.getItem(GLYPH_STATE_STORAGE_KEY);
        const parsedGlyphData = rawGlyphData ? JSON.parse(rawGlyphData) : null;
        if (parsedGlyphData && typeof parsedGlyphData === "object") {
            glyphData = parsedGlyphData;
        }

        const rawGuideLines = window.localStorage.getItem(GUIDELINES_STORAGE_KEY);
        const parsedGuideLines = rawGuideLines ? JSON.parse(rawGuideLines) : null;
        if (parsedGuideLines && typeof parsedGuideLines === "object") {
            guideLines = parsedGuideLines;
        }
    } catch {
        // Fall back to defaults if local storage is unavailable or malformed.
    }

    const glyphKeys = initialConfigs ? Object.keys(initialConfigs) : [];
    if (glyphKeys.length === 0) {
        console.error("fontData: initialConfigs is empty or undefined", initialConfigs);
        return null;
    }
    const hydratedGlyphData = Object.fromEntries(
        glyphKeys.map((key) => {
            const storedGlyph = glyphData[key] || {};
            const config = initialConfigs[key];
            if (!config) {
                return [key, { ...storedGlyph, config: {}, nodeSize: [], nodeX: [], nodeY: [], pointDeltas: {} }];
            }
            const nodeCount = Array.isArray(config.nodes) ? config.nodes.length : 0;
            return [
                key,
                {
                    ...storedGlyph,
                    // Reattach source config to preserve function-based node formulas.
                    config,
                    nodeSize:
                        Array.isArray(storedGlyph.nodeSize) &&
                        storedGlyph.nodeSize.length === nodeCount
                            ? storedGlyph.nodeSize
                            : (config.nodes ?? []).map((node) => node.default),
                    nodeX:
                        Array.isArray(storedGlyph.nodeX) && storedGlyph.nodeX.length === nodeCount
                            ? storedGlyph.nodeX
                            : new Array(nodeCount).fill(0),
                    nodeY:
                        Array.isArray(storedGlyph.nodeY) && storedGlyph.nodeY.length === nodeCount
                            ? storedGlyph.nodeY
                            : new Array(nodeCount).fill(0),
                    pointDeltas:
                        storedGlyph.pointDeltas && typeof storedGlyph.pointDeltas === "object"
                            ? storedGlyph.pointDeltas
                            : {},
                },
            ];
        }),
    );
    return { hydratedGlyphData, glyphKeys, guideLines };
}
