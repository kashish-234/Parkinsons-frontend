interface Props {
  ciLow:       number;
  ciHigh:      number;
  probability: number;
}

export default function ConfidenceInterval({ ciLow, ciHigh, probability }: Props) {
  const width   = ciHigh - ciLow;
  const isWide  = width > 0.4;

  return (
    <div style={{ marginBottom: "1.5rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between",
                    fontSize: "0.9rem", color: "var(--muted)",
                    marginBottom: "0.4rem" }}>
        <span>95% confidence interval</span>
        <span style={{ color: isWide ? "var(--warning)" : "var(--muted)" }}>
          width: {width.toFixed(3)}{isWide ? " — high uncertainty" : ""}
        </span>
      </div>

      <div style={{ position: "relative", height: 12,
                    background: "var(--surface)",
                    border: "1px solid var(--border)",
                    borderRadius: "var(--radius)" }}>
        {/* CI band */}
        <div style={{
          position:   "absolute",
          left:       `${ciLow * 100}%`,
          width:      `${width * 100}%`,
          height:     "100%",
          background: isWide ? "var(--warning)" : "var(--accent)",
          opacity:    0.3,
          borderRadius: "var(--radius)",
        }} />
        {/* Point estimate */}
        <div style={{
          position:     "absolute",
          left:         `${probability * 100}%`,
          width:        3,
          height:       "100%",
          background:   "var(--accent)",
          transform:    "translateX(-50%)",
          borderRadius: 2,
        }} />
      </div>

      <div style={{ display: "flex", justifyContent: "space-between",
                    fontSize: "0.78rem", color: "var(--muted)",
                    marginTop: "0.25rem" }}>
        <span>{(ciLow * 100).toFixed(1)}%</span>
        <span>{(ciHigh * 100).toFixed(1)}%</span>
      </div>
    </div>
  );
}