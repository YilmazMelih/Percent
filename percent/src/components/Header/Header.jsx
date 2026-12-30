import Chevron from "../Chevron";
import { Link, useLocation } from "react-router-dom";
import React, { useState, useEffect, useRef } from "react";
import "./Header.css";
import { useModal } from "../../contexts/ModalContext";
import arrowLeft from "../../assets/images/arrow-left.svg";
import arrowRight from "../../assets/images/arrow-right.svg";
import icon from "../../assets/images/icon.png";
import percentGif from "../../assets/images/Percent.gif";
import percentStatic from "../../assets/images/Percent.png"; // Import the static PNG
import downloadIcon from "../../assets/images/download.svg";
import ExportPage from "../Pages/Export/Export";

function Header({ compact = false }) {
    const [showLinks, setShowLinks] = useState(false);
    useEffect(() => { setShowLinks(false); }, [compact]);
    const location = useLocation();
    const isHomePage = location.pathname === "/";
    const [isExportPanelOpen, setExportPanelOpen] = useState(false);
    const [isExportPanelVisible, setExportPanelVisible] = useState(false);
    const exportPageRef = useRef(null);
    const navContainerRef = useRef(null);
    const exportOpenedAtRef = useRef(0);
    const [logoSrc, setLogoSrc] = useState(percentStatic); // Default to the static PNG

    // Preload the GIF to prevent flickering on first hover
    useEffect(() => {
        const img = new Image();
        img.src = percentGif;
    }, []);

    const closeExportPanel = () => {
        setExportPanelOpen(false);
        exportOpenedAtRef.current = 0;
    };

    // Allow other parts of the app (e.g. the editor tutorial) to imperatively
    // open or close the export dropdown via a custom event so we don't have to
    // lift the export state into a context.
    useEffect(() => {
        const handler = (event) => {
            const open = event?.detail?.open === true;
            if (open) {
                exportOpenedAtRef.current = Date.now();
                setExportPanelVisible(true);
                setExportPanelOpen(true);
            } else {
                setExportPanelOpen(false);
                exportOpenedAtRef.current = 0;
            }
        };
        window.addEventListener("tutorial:set-export-open", handler);
        return () => window.removeEventListener("tutorial:set-export-open", handler);
    }, []);

    const handleExportButtonClick = () => {
        if (isExportPanelOpen) {
            // Prevent accidental "click-through" export when opening the panel.
            if (Date.now() - exportOpenedAtRef.current < 250) return;
            exportPageRef.current?.triggerExport();
        } else {
            exportOpenedAtRef.current = Date.now();
            setExportPanelVisible(true);
            setExportPanelOpen(true);
        }
    };

    const about = useRef(null);
    if (isHomePage) return (
        <header className="header play-header">
            <Link to="/" className="header-title">
                <img src={percentStatic} alt="" className="header-logo" />Percent
            </Link>
            <button className="about-trigger" onClick={() => about.current.showModal()}>About</button>
            <dialog ref={about} className="project-about" aria-labelledby="about-title">
                <form method="dialog">
                    <h2 id="about-title">About Percent</h2>
                    <button aria-label="Close about">×</button>
                </form>
                <div className="about-content">
                    <p>We built Percent at Boston University through the Technology Innovation Program
                        with @BU Spark! and @Innovate BU.</p>
                    <section>
                        <h3>Our vision</h3>
                        <p>Our goal is to make professional type design more affordable and easier to
                            learn, teach, and practice.</p>
                        <p>Percent gives designers, educators, and students a way to shape letters
                            with circles. You can adjust shared strokes across a typeface, refine
                            individual letters, and export an OpenType font file (.otf) you can install and use.</p>
                    </section>
                    <section>
                        <h3>What’s next</h3>
                        <p>We aim to extend our circle-based editing system to imported fonts so
                            designers can use existing typefaces as starting points for new designs.</p>
                        <p>We’re also exploring how to translate natural language into editable
                            type parameters. For example, you could describe a typeface as
                            “more condensed, with higher contrast” and then fine-tune the suggested
                            changes to letter width and stroke contrast.</p>
                    </section>
                    <section>
                        <h3>Team</h3>
                        <dl>
                            <div><dt>Alara Kalfazade</dt><dd>Research &amp; Design</dd></div>
                            <div><dt>Margarita Gomez-Puche</dt><dd>Design &amp; Research</dd></div>
                            <div><dt>Melih Yilmaz</dt><dd>Development &amp; Design</dd></div>
                            <div><dt>Yue Zhou</dt><dd>Design &amp; Development</dd></div>
                        </dl>
                    </section>
                    <section>
                        <h3>Get in touch</h3>
                        <p>For feedback, collaboration, or investment, email <a href="mailto:zhouyue@bu.edu">zhouyue@bu.edu</a>.</p>
                    </section>
                </div>
            </dialog>
        </header>
    );

    const collapsed = compact && !showLinks && !isExportPanelOpen;
    return (
        <header className={`header${isExportPanelOpen ? " export-overlay-active" : ""}`}>
            <div className="header-brand">
                <Link
                     to="/"
                     className="header-title"
                     onMouseEnter={() => setLogoSrc(percentGif)}
                     onMouseLeave={() => setLogoSrc(percentStatic)}
                 >
                     <img src={logoSrc} alt="Logo" className="header-logo" />
                 </Link>
            </div>
            <nav className="header-nav" onBlur={e => {
                if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setShowLinks(false);
            }} onKeyDown={e => {
                if (e.key === "Escape") setShowLinks(false);
            }}>
                        {isExportPanelVisible && (
                            <div
                                className={`export-mode-backdrop${isExportPanelOpen ? " visible" : ""}`}
                                onClick={closeExportPanel}
                                aria-hidden="true"
                            />
                        )}
                        <div
                            ref={navContainerRef}
                            data-tutorial-id="editor-export-panel"
                            className={`classroom-nav-container ${collapsed ? "nav-compact" : ""} loaded ${isExportPanelOpen ? "expanded" : ""}`}
                            onTransitionEnd={(event) => {
                                if (
                                    event.target === navContainerRef.current &&
                                    event.propertyName === "max-height" &&
                                    !isExportPanelOpen
                                ) {
                                    setExportPanelVisible(false);
                                }
                            }}
                        >
                            {collapsed && <button className="editor-expand-nav" onClick={() => setShowLinks(true)}>
                                Editor
                                <Chevron />
                            </button>}
                            <div className="classroom-nav-main" hidden={collapsed}>
                                <span className="start-text">Start</span>
                                <div className="classroom-links">
                                    <Link
                                        to="/system"
                                        className={
                                            location.pathname === "/system" && !isExportPanelOpen
                                                ? "active"
                                                : ""
                                        }
                                        onClick={closeExportPanel}
                                    >
                                        System
                                        {location.pathname === "/system" && !isExportPanelOpen && (
                                            <img
                                                src={arrowRight}
                                                alt=""
                                                className="classroom-active-arrow"
                                            />
                                        )}
                                    </Link>
                                    <Link
                                        to="/editor"
                                        className={
                                            location.pathname === "/editor" && !isExportPanelOpen
                                                ? "active"
                                                : ""
                                        }
                                        onClick={closeExportPanel}
                                    >
                                        {location.pathname === "/editor" && !isExportPanelOpen && (
                                            <img
                                                src={arrowLeft}
                                                alt=""
                                                className="editor-active-arrow"
                                            />
                                        )}
                                        Editor
                                        {location.pathname === "/editor" && !isExportPanelOpen && (
                                            <img
                                                src={arrowRight}
                                                alt=""
                                                className="classroom-active-arrow"
                                            />
                                        )}
                                    </Link>
                                    <a
                                        href="#"
                                        role="button"
                                        onClick={(e) => {
                                            e.preventDefault();
                                            handleExportButtonClick();
                                        }}
                                        className={`export-link${isExportPanelOpen ? " active" : ""}`}
                                    >
                                        Export
                                        <img
                                            src={downloadIcon}
                                            alt="Download"
                                            className={`download-icon${isExportPanelOpen ? " visible" : ""}`}
                                        />
                                    </a>
                                </div>
                            </div>
                            <div className="export-panel-content">
                                {isExportPanelVisible && (
                                    <>
                                        {/* Diagnostic marker */}
                                        <div style={{ display: 'none' }}>ExportPage Rendered</div>
                                        <ExportPage ref={exportPageRef} isExpanded={isExportPanelOpen} />
                                    </>
                                )}
                            </div>
                        </div>
            </nav>
        </header>
    );
}

export default Header;
