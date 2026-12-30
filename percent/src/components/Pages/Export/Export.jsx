import React, { useState, forwardRef, useImperativeHandle, useRef } from "react";
import "./Export.css";
import { exportGlyphBasePaths } from "../EditorPage/exportGlyphBasePath";
import { getHydratedExportPayload } from "./fontData";
import PreviewToolbar from "./PreviewToolbar";

const ExportPage = forwardRef(({ isExpanded }, ref) => {
    const [filename, setFilename] = useState("my-font");
    const [format, setFormat] = useState("otf");
    const exportButtonRef = useRef(null);

    const payload = getHydratedExportPayload();
    
    const handleExport = () => {
        if (!payload) return;
        const { hydratedGlyphData, glyphKeys, guideLines } = payload;
        exportGlyphBasePaths(hydratedGlyphData, glyphKeys, guideLines, filename, format);
    };

    useImperativeHandle(ref, () => ({
        triggerExport: () => {
            if (exportButtonRef.current) {
                exportButtonRef.current.click();
            }
        },
    }));

    if (!payload) {
        return (
            <div className="export-container" style={{ padding: '20px', textAlign: 'center' }}>
                <h1 className="export-title">Export</h1>
                <p>Loading export data...</p>
                <p style={{ fontSize: '12px', color: '#666' }}>If this persists, check if initialConfigs is loaded.</p>
            </div>
        );
    }

    try {
        return (
            <div className="export-container">
                <h1 className="export-title">Font Name</h1>
                <div className="input-row">
                    <input
                        type="text"
                        id="filename"
                        value={filename}
                        onChange={(e) => setFilename(e.target.value)}
                        className="filename-input"
                    />
                    <div className="format-options">
                        <button
                            className={`format-button ${format === "otf" ? "active" : ""}`}
                            aria-pressed={format === "otf"}
                            onClick={() => setFormat("otf")}
                        >
                            OTF
                        </button>
                        <button
                            className={`format-button ${format === "ttf" ? "active" : ""}`}
                            aria-pressed={format === "ttf"}
                            onClick={() => setFormat("ttf")}
                        >
                            TTF
                        </button>
                    </div>
                </div>

                <PreviewToolbar isExpanded={isExpanded} />

                <div className="export-button-container">
                    <button ref={exportButtonRef} onClick={handleExport} className="export-button">
                        {`Export ${filename}.${format}`}
                    </button>
                </div>
            </div>
        );
    } catch (error) {
        console.error("ExportPage render error:", error);
        return <div className="export-container">Something went wrong rendering the export panel.</div>;
    }
});

export default ExportPage;
