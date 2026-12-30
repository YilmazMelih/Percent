import { useLayoutEffect, useRef, useState } from "react";
import "./ZoomCanvas.css";

export const minZoom = 0.35;
export const maxZoom = 2.5;
const clamp = value => Math.min(maxZoom, Math.max(minZoom, value));

export default function ZoomCanvas({ zoom, setZoom, baseWidth, contentWidth = 0, groupId, children }) {
    const viewport = useRef(null);
    const [size, setSize] = useState({ width: 1000, height: 600 });
    const [scroll, setScroll] = useState(0);
    useLayoutEffect(() => {
        const el = viewport.current;
        const measure = () => {
            if (el.clientWidth && el.clientHeight) setSize({ width: el.clientWidth, height: el.clientHeight });
        };
        const observer = new ResizeObserver(measure);
        observer.observe(el);
        measure();
        function wheel(e) {
            if (e.ctrlKey) {
                e.preventDefault();
                setZoom(value => clamp(value * Math.exp(-e.deltaY * 0.01)));
            }
        }
        el.addEventListener("wheel", wheel, { passive: false });
        return () => {
            observer.disconnect();
            el.removeEventListener("wheel", wheel);
        };
    }, [setZoom]);

    const inset = Math.min(104, size.width * 0.22);
    const scale = zoom * Math.max(0.1, Math.min((size.width - inset - 32) / baseWidth, size.height / 410));
    const width = Math.max(size.width, inset + contentWidth * scale + 32);
    const height = Math.max(size.height, scale * 380);
    useLayoutEffect(() => {
        const el = viewport.current;
        el.scrollTop = (height - el.clientHeight) / 2;
        if (zoom <= 1) el.scrollLeft = 0;
    }, [height, zoom]);
    useLayoutEffect(() => {
        viewport.current.scrollLeft = 0;
    }, [groupId]);
    const step = amount => setZoom(value => clamp(Math.round((value + amount) * 100) / 100));

    return (
        <>
            <div className="zoom-viewport" ref={viewport} onScroll={e => setScroll(e.currentTarget.scrollLeft)}>
                <div style={{ width, height }}>
                    {children({ width: width / scale, height: height / scale, left: -inset / scale, scale, scroll })}
                </div>
            </div>
            <div className="zoom-controls" role="group" aria-label="Workspace zoom" onKeyDown={e => e.stopPropagation()} onClick={e => e.stopPropagation()}>
                <button aria-label="Zoom out" disabled={zoom <= minZoom} onClick={() => step(-0.1)}>−</button>
                <button title="Reset zoom" onClick={() => setZoom(1)}>{Math.round(zoom * 100)}%</button>
                <button aria-label="Zoom in" disabled={zoom >= maxZoom} onClick={() => step(0.1)}>+</button>
            </div>
        </>
    );
}
