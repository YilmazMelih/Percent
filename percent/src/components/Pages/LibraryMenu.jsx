import { Link } from "react-router-dom";
import brandMark from "../../assets/images/Percent.png";
import lightbulbIcon from "../../assets/images/Lightbulb.svg";
import bookIcon from "../../assets/images/Book.svg";

export const paneWidthsKey = "editor:glyphModePaneWidths:v1";
export const sidebarKey = "percent:sidebarOpen:v1";
export const minWidth = 190;
export const maxWidth = 350;

export default function LibraryMenu({ onCollapse, tutorialRef, onAnatomy }) {
    return (
        <>
            <div className="library-brand">
                <Link to="/"><img src={brandMark} alt="" />Percent</Link>
                <button aria-label="Collapse sidebar" onClick={() => onCollapse()}><SidebarIcon /></button>
            </div>
            <div className="library-help">
                <button onClick={() => tutorialRef.current?.restart()}><img src={lightbulbIcon} alt="" />Tutorial</button>
                <button onClick={() => onAnatomy()}><img src={bookIcon} alt="" />Type Anatomy</button>
            </div>
        </>
    );
}

export function SidebarIcon() {
    return <svg width="19" height="19" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
        <rect x="2" y="3" width="16" height="14" rx="3" />
        <path d="M8 3v14" />
    </svg>;
}
