interface ModalityResult {
  modality:    string;
  probability: number;
  available?:  boolean;
}

interface Props {
  modalities: ModalityResult[];
}

const ALL_MODALITIES = ["gait", "speech", "tapping",
                        "rem", "handwriting", "neuroimaging"];

export default function ModalityBadges({ modalities }: Props) {
  const available = new Set(modalities.map(m => m.modality));

  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem",
                  marginBottom: "1.5rem" }}>
      {ALL_MODALITIES.map(mod => {
        const submitted = available.has(mod);
        return (
          <span key={mod} style={{
            padding:      "0.25rem 0.75rem",
            borderRadius: "999px",
            fontSize:     "0.82rem",
            fontWeight:   500,
            background:   submitted ? "var(--accent)" : "var(--surface)",
            color:        submitted ? "#fff" : "var(--muted)",
            border:       "1px solid var(--border)",
          }}>
            {submitted ? "✓ " : ""}{mod}
          </span>
        );
      })}
    </div>
  );
}