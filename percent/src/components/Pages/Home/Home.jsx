import { useState, useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import UserGlyphWord from "./UserGlyphWord";
import Chevron from "../../Chevron";
import InteractiveBackground from "../../InteractiveBackground/InteractiveBackground";
import "./Home.css";

const steps = [
    ["Shape", "Drag a circle to change the weight of a stroke.", "Aa"],
    ["Connect", "Move one circle to reshape a family of letters.", "FTPL"],
    ["Export", "Preview your typeface at different sizes, then export an OpenType font file (.otf)."],
];

function ExportSample() {
    return (
        <div className="play-example export-specimen">
            {["AaBbCc", "AaBbCcDdEeFf", "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
                "abcdefghijklmnopqrstuvwxyz"].map(line => (
                <UserGlyphWord key={line} text={line} saved />
            ))}
        </div>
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
                    {steps.map(([title, copy, letters], i) => (
                        <article key={title}>
                            <h3><small>0{i+1}</small>{title}</h3>
                            <p>{copy}</p>
                            {letters ? (
                                <div className="play-example">
                                    <UserGlyphWord text={letters} weight={0.72} interactive linked={i === 1} />
                                </div>
                            ) : (
                                <ExportSample />
                            )}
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
