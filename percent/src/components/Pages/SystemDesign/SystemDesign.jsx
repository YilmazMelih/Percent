import { useEffect, useMemo, useRef, useState } from "react";
import { NODE_SIZE_GROUPS } from "../EditorPage/nodeGroups";
import { GLYPH_CONFIGS } from "../../../engine/fonts/glyphConfigs";
import { Allotment } from "allotment";
import Header from "../../Header/Header";
import LibraryMenu, { SidebarIcon, paneWidthsKey, sidebarKey, minWidth, maxWidth } from "../LibraryMenu";
import { useLocalStorageBoolean, useLocalStorageJson } from "../../../hooks/useLocalStorageState";
import GroupLibrary from "./GroupLibrary";
import SystemWorkspace from "./SystemWorkspace";
import PageTutorial from "../../Tutorial/PageTutorial";
import TypefaceAnatomyOverlay from "../../TypefaceAnatomyOverlay";

export default function SystemDesign() {
    const [sidebarOpen, setSidebarOpen] = useLocalStorageBoolean(sidebarKey, true);
    const [widths, setWidths] = useLocalStorageJson(paneWidthsKey, { glyph: 280, typing: minWidth });
    const width = Math.min(maxWidth, Math.max(minWidth, widths.glyph || 280));
    const [activeMode, setActiveMode] = useState(NODE_SIZE_GROUPS[0].id);
    const [selectedVariant, setSelectedVariant] = useState(0);
    const tutorialRef = useRef(null);
    const [isAnatomyOverlayOpen, setIsAnatomyOverlayOpen] = useState(false);

    // Reset variant selection whenever the active mode changes
    useEffect(() => {
        setSelectedVariant(0);
    }, [activeMode]);

    const tutorialSteps = useMemo(
        () => [
            {
                target: "body",
                placement: "center",
                title: "System Editor",
                content:
                    "Welcome to the System Editor! Here you can edit glyphs together through shared components to create a cohesive type system.",
            },
            {
                target: '[data-tutorial-id="system-leftmost-node"]',
                placement: "right",
                title: "Multi-edit Letter Unity",
                content:
                    "Edit letters as a connected system. Click, drag, and resize a circle to see all linked letters update.",
                video: "/tutorialVideos/Resizing Circles.mp4",
                spotlightPadding: 16,
            },
            {
                target: '[data-tutorial-id="system-mode-links"]',
                placement: "right",
                before: async () => {
                    setSidebarOpen(true);
                    await new Promise(resolve => setTimeout(resolve, 100));
                },
                title: "Letter Groups",
                content: "Letters are grouped by shared components. Edit one to update the group",
                spotlightPadding: 12,
            },
            {
                target: '[data-tutorial-id="system-variant-picker"]',
                placement: "right",
                title: "Linked Circles",
                content:
                    "Choose a stroke in the sidebar. The green circles show which letters will change together.",
                spotlightPadding: 12,
                // Switch to the multi-variant "NMW" group before this step renders so
                // the variant picker actually appears on screen as the highlight target.
                before: async () => {
                    setActiveMode("NMW");
                    // Give React a tick to render the variant picker before
                    // Joyride measures the target element.
                    await new Promise((resolve) => window.setTimeout(resolve, 100));
                },
            },
        ],
        [],
    );

    return (
        <div className="editor-container">
            <div className="editor-split">
                <Allotment defaultSizes={[width, Math.max(100, window.innerWidth - width)]}
                    onDragEnd={sizes => {
                        if (sizes?.[0]) setWidths(prev => ({ ...prev, glyph: sizes[0] }));
                    }}>
                    <Allotment.Pane visible={sidebarOpen} preferredSize={width} minSize={minWidth} maxSize={maxWidth}>
                        <div className="editor-library">
                            <LibraryMenu onCollapse={() => setSidebarOpen(false)} tutorialRef={tutorialRef}
                                onAnatomy={() => setIsAnatomyOverlayOpen(true)} />
                            <GroupLibrary activeMode={activeMode} onModeChange={setActiveMode}
                                selectedVariant={selectedVariant} onVariantChange={setSelectedVariant} />
                        </div>
                    </Allotment.Pane>
                    <Allotment.Pane>
                        <Header />
                        {!sidebarOpen && <button className="editor-reopen" aria-label="Open sidebar"
                            onClick={() => setSidebarOpen(true)}><SidebarIcon /></button>}
                        <SystemWorkspace activeMode={activeMode} selectedVariant={selectedVariant}
                            initialConfigs={GLYPH_CONFIGS} />
                    </Allotment.Pane>
                </Allotment>
            </div>
            <PageTutorial
                ref={tutorialRef}
                storageKey="tutorial:system:seen:v1"
                steps={tutorialSteps}
            />
            <TypefaceAnatomyOverlay
                open={isAnatomyOverlayOpen}
                onClose={() => setIsAnatomyOverlayOpen(false)}
            />
        </div>
    );
}
