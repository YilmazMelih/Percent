import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import UserGlyphWord from "./UserGlyphWord";
import Chevron from "../../Chevron";
import InteractiveBackground from "../../InteractiveBackground/InteractiveBackground";
import "./Home.css";

const steps = [
    ["Shape", "Resizing a circle changes the weight of a stroke.", "Resize circles.mp4"],
    ["Proportion", "Moving a guide adjusts letter heights across the typeface.", "Guidelines.mp4"],
    ["Preview & export", "Check a word, then export an installable font file.", "type in workspace.mp4"],
];

function TutorialClip({ file }) {
    const ref = useRef(null);
    useEffect(() => {
        const video = ref.current;
        const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
        let visible = false;
        function syncPlayback() {
            if (visible && !motion.matches && !document.hidden) {
                video.play().catch(() => {}); // Autoplay may be disabled by the browser.
            } else {
                video.pause();
            }
        }
        const observer = new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            syncPlayback();
        });
        observer.observe(video);
        motion.addEventListener("change", syncPlayback);
        document.addEventListener("visibilitychange", syncPlayback);
        return () => {
            observer.disconnect();
            motion.removeEventListener("change", syncPlayback);
            document.removeEventListener("visibilitychange", syncPlayback);
        };
    }, []);
    return (
        <video ref={ref} className="play-example" muted loop playsInline preload="metadata"
            disablePictureInPicture aria-hidden="true" src={`/tutorialVideos/${file}#t=0.1`} />
    );
}

export default function Home() {
    const hero = useRef(null);
    const [heroRect, setHeroRect] = useState(null);
    useEffect(() => {
        const observer = new ResizeObserver(() => {
            const { width, height } = hero.current.getBoundingClientRect();
            setHeroRect({ left: (innerWidth - width) / 2, top: (innerHeight - height) / 2, width, height });
        });
        observer.observe(hero.current);
        return () => observer.disconnect();
    }, []);
    const [word, setWord] = useState("Percent");
    return (
        <div className="play-home">
            <section className="play-hero">
                {heroRect && <InteractiveBackground heroRect={heroRect} />}
                <div className="play-stage">
                    <h1 ref={hero}><UserGlyphWord text="Percent" weight={0.72} intro /></h1>
                    <p>Design fonts by shaping circles.</p>
                    <Link className="play-cta" to="/system" onClick={() => window.scrollTo(0, 0)}>Start designing</Link>
                </div>
                <a className="play-more" href="#about">How it works<Chevron /></a>
            </section>
            <section id="about">
                <h2>How it works</h2>
                <div className="play-steps">
                    {steps.map(([title, copy, file], i) => (
                        <article key={title}>
                            <h3><small>0{i+1}</small>{title}</h3>
                            <p>{copy}</p>
                            <TutorialClip file={file} />
                        </article>
                    ))}
                </div>
            </section>
            <section className="play-specimen">
                <h2>Your typeface</h2>
                <p>Try the letters from your editor. Type a word below.</p>
                <input aria-label="Sample word" placeholder="Type A–Z" value={word} maxLength={18}
                    onChange={e => setWord(e.target.value.replace(/[^a-zA-Z ]/g, ""))} />
                <div><UserGlyphWord text={word.trim() || "Percent"} saved /></div>
                <Link className="play-cta" to="/system" onClick={() => window.scrollTo(0, 0)}>Start designing</Link>
            </section>
        </div>
    );
}
