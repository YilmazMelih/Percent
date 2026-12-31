import { computeGlyphPoints } from "../../../engine/project";
import opentype from "opentype.js";

export function buildOpenTypeFont(glyphData, glyphKeys, guideLines, familyName = "Test Font") {
    const notdefGlyph = new opentype.Glyph({
        name: ".notdef",
        advanceWidth: 200, //to change?
        path: new opentype.Path(),
    });
    const openTypeGlyphs = glyphKeys.map((key) => {
        const savedGlyph = glyphData[key];
        const { config, nodeSize, nodeX, nodeY, pointDeltas } = savedGlyph;
        const prePoints = computeGlyphPoints(
            config,
            nodeSize,
            nodeX,
            nodeY,
            guideLines,
            pointDeltas,
        );
        const defaultLSB = 20;
        const defaultRSB = 20;
        // Only points actually drawn by config.basePath drive metrics. Author-time
        // helper points in config.points (unused by any segment) don't move with
        // node translations and would pin advance width to stale coordinates.
        const usedNames = new Set();
        for (const seg of config.basePath || []) {
            for (const name of seg?.points || []) {
                if (name) usedNames.add(name);
            }
        }
        const usedXs = Array.from(usedNames)
            .map((name) => prePoints[name]?.x)
            .filter((x) => Number.isFinite(x));
        const fallbackXs = Object.values(prePoints)
            .map((pt) => pt.x)
            .filter((x) => Number.isFinite(x));
        const xs = usedXs.length > 0 ? usedXs : fallbackXs;
        const xMin = Math.min(...xs);
        const xMax = Math.max(...xs);
        const points = Object.fromEntries(
            Object.entries(prePoints).map(([key, pt]) => [
                key,
                { x: pt.x - xMin + (config.lsb ?? defaultLSB), y: guideLines.baseline - pt.y },
            ]),
        );
        const curPath = new opentype.Path();
        for (const seg of config.basePath) {
            const cmd = seg.cmd;
            //Access a point: points[seg.points[i]].x, .y
            switch (cmd) {
                case "M":
                    curPath.moveTo(points[seg.points[0]].x, points[seg.points[0]].y);
                    break;
                case "L":
                    curPath.lineTo(points[seg.points[0]].x, points[seg.points[0]].y);
                    break;
                case "Q":
                    curPath.quadTo(
                        points[seg.points[0]].x,
                        points[seg.points[0]].y,
                        points[seg.points[1]].x,
                        points[seg.points[1]].y,
                    );
                    break;
                case "C":
                    curPath.curveTo(
                        points[seg.points[0]].x,
                        points[seg.points[0]].y,
                        points[seg.points[1]].x,
                        points[seg.points[1]].y,
                        points[seg.points[2]].x,
                        points[seg.points[2]].y,
                    );
                    break;
                case "Z":
                    curPath.close();
                    break;
                default:
                    console.warn(`Unknown command: ${cmd}`);
                    break;
            }
        }
        const GL = new opentype.Glyph({
            name: key,
            unicode: config.unicode,
            advanceWidth: xMax - xMin + (config.rsb ?? defaultRSB) + (config.lsb ?? defaultLSB), //TBD??
            path: curPath,
        });
        return GL;
    });
    // Designers can move the baseline below the descender. Preserve
    // their outlines and derive the font metric from the ink in that case.
    const descent = guideLines.baseline - guideLines.descender;
    const descender = descent <= 0
        ? descent
        : Math.min(0, ...openTypeGlyphs.map(glyph => Math.floor(glyph.getBoundingBox().y1)));

    return new opentype.Font({
        familyName,
        styleName: "Regular",
        unitsPerEm: 250, //TBD
        ascender: guideLines.baseline - guideLines.ascender, //TBD
        descender,
        glyphs: [notdefGlyph, ...openTypeGlyphs],
    });
}

export function buildFontArrayBuffer(glyphData, glyphKeys, guideLines, familyName = "Test Font") {
    const font = buildOpenTypeFont(glyphData, glyphKeys, guideLines, familyName);
    return font.toArrayBuffer();
}

export function exportGlyphBasePaths(glyphData, glyphKeys, guideLines, filename, format) {
    const safeFilename = (filename || "out").trim() || "out";
    const font = buildOpenTypeFont(glyphData, glyphKeys, guideLines, safeFilename);
    const buffer = font.toArrayBuffer();

    const normalizedFormat = (format || "otf").toLowerCase();
    const extension = normalizedFormat === "ttf" ? "ttf" : "otf";
    const mimeType = extension === "ttf" ? "font/ttf" : "font/opentype";
    const blob = new Blob([buffer], { type: mimeType });
    const url = URL.createObjectURL(blob);

    const a = document.createElement("a");
    a.href = url;
    a.download = `${safeFilename}.${extension}`;
    document.body.appendChild(a);
    a.click();

    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}
