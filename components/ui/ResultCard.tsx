interface Props {
  result: {
    probability: number;
    risk_label:  string;
    ci_low:      number;
    ci_high:     number;
    job_id:      string;
  };
}

const RISK_COLOURS: Record<string, string> = {
  high:              "var(--danger)",
  borderline:        "var(--warning)",
  low:               "var(--success)",
  high_low_confidence:       "var(--danger)",
  borderline_low_confidence: "var(--warning)",
  low_low_confidence:        "var(--success)",
};

export default function ResultCard({ result }: Props) {
  const pct   = (result.probability * 100).toFixed(1);
  const color = RISK_COLOURS[result.risk_label] ?? "var(--muted)";
  const isLowConf = result.risk_label.includes("low_confidence");

  return (
    <div style={{
      padding:      "1.5rem",
      border:       `2px solid ${color}`,
      borderRadius: "var(--radius-lg)",
      marginBottom: "1.5rem",
    }}>
      <div style={{ display: "flex", alignItems: "baseline",
                    gap: "1rem", flexWrap: "wrap" }}>
        <span style={{ fontSize: "3rem", fontWeight: 600, color }}>
          {pct}%
        </span>
        <span style={{ fontSize: "1.1rem", color }}>
          P(Parkinson's disease)
        </span>
      </div>

      <div style={{ marginTop: "0.5rem", display: "flex",
                    alignItems: "center", gap: "0.75rem" }}>
        <span style={{
          background:    color,
          color:         "#fff",
          padding:       "0.2rem 0.75rem",
          borderRadius:  "999px",
          fontSize:      "0.85rem",
          fontWeight:    500,
        }}>
          {result.risk_label.replace(/_/g, " ")}
        </span>
        {isLowConf && (
          <span style={{ fontSize: "0.8rem", color: "var(--warning)" }}>
            Low confidence — fewer than 3 modalities submitted
          </span>
        )}
      </div>

      <p style={{ marginTop: "0.75rem", color: "var(--muted)",
                  fontSize: "0.9rem" }}>
        Job ID: {result.job_id}
      </p>
    </div>
  );
}