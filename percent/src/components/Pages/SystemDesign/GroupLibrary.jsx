import { NODE_SIZE_GROUPS } from "../EditorPage/nodeGroups";
import "./GroupLibrary.css";

const groups = {
    FTPLIl: ["Vertical stems", "Each letter has a straight upright stroke. Change its weight to give the capitals and lowercase l a consistent stem.", ["Stem"]],
    NMW: ["Diagonals", "The diagonal in N matches the inner strokes of M and W. Their other sloping strokes can be adjusted in pairs.", ["Inner left", "Inner right", "Outer left", "Outer right"]],
    CO: ["Round forms", "C and O share a curved outline. C opens on the right, so only O has a stroke there.", ["Top", "Right", "Bottom", "Left"]],
    pqdb: ["Bowls and stems", "These letters combine a round bowl and an upright stem. The same two parts appear in different orientations.", ["Bowl", "Stem"]],
    unh: ["Arches", "Turn n upside down and its arch becomes the curve in u. The h shares the arch of n with a taller stem.", ["Arch side", "Stem side"]],
};

export default function GroupLibrary({ activeMode, onModeChange, selectedVariant, onVariantChange }) {
    const [title, description, strokes] = groups[activeMode];
    const variants = NODE_SIZE_GROUPS.filter(group => group.id === activeMode);
    const current = variants.find(group => (group.no ?? 0) === selectedVariant) ?? variants[0];
    const letters = current.members.filter(member => member.nodeName).map(member => member.glyph);
    return (
        <div className="group-library">
            <h3>Letter groups</h3>
            <nav data-tutorial-id="system-mode-links" aria-label="Letter groups">
                {Object.entries(groups).map(([id, [name]]) => (
                    <button key={id} aria-pressed={id === activeMode} onClick={() => onModeChange(id)}>
                        <strong>{[...id].join(" ")}</strong>
                        <span>{name}</span>
                    </button>
                ))}
            </nav>
            <section>
                <h3>Why these letters?</h3>
                <p>{description}</p>
                {variants.length > 1 && (
                    <div className="stroke-picker" data-tutorial-id="system-variant-picker" role="group" aria-label={title}>
                        {variants.map(({ no }) => (
                            <button key={no} aria-pressed={no === selectedVariant}
                                onClick={() => onVariantChange(no)}>{strokes[no]}</button>
                        ))}
                    </div>
                )}
                <p aria-live="polite">Editing <b>{letters.join(" · ")}</b></p>
            </section>
        </div>
    );
}
