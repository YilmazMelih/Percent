import { useLayoutEffect, useRef } from "react";
import "./TypefaceAnatomyOverlay.css";

export default function TypefaceAnatomyOverlay({ open, onClose }) {
    const ref = useRef(null);
    useLayoutEffect(() => {
        if (!open) return;
        const dialog = ref.current;
        dialog.showModal();
        return () => dialog.close();
    }, [open]);

    if (!open) return null;

    return (
        <dialog
            ref={ref}
            className="type-anatomy-overlay"
            aria-label="Typeface Anatomy"
            onCancel={onClose}
            onClick={event => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <img src="/TypefaceAnatomy.png" alt="Typeface anatomy reference" draggable={false} />
            <button type="button" aria-label="Close type anatomy" onClick={onClose}>
                <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true">
                    <path d="M4 4L16 16M16 4L4 16" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
                </svg>
            </button>
        </dialog>
    );
}
