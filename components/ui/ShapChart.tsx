"use client";
import { BarChart, Bar, XAxis, YAxis, Tooltip,
         ReferenceLine, ResponsiveContainer, Cell } from "recharts";

interface ShapFeature {
  name:  string;
  value: number;
  rank:  number;
}

interface ModalityResult {
  modality:     string;
  shap_features: ShapFeature[];
}

interface Props {
  modalityResults: ModalityResult[];
}

export default function ShapChart({ modalityResults }: Props) {
  // Flatten all SHAP features across modalities, prefix by modality
  const allFeatures = modalityResults.flatMap(mr =>
    (mr.shap_features || []).slice(0, 5).map(f => ({
      name:  `${mr.modality}: ${f.name}`,
      value: f.value,
    }))
  ).sort((a, b) => Math.abs(b.value) - Math.abs(a.value)).slice(0, 15);

  return (
    <div style={{ marginBottom: "1.5rem" }}>
      <h3 style={{ fontSize: "1rem", marginBottom: "0.5rem" }}>
        Feature importance (SHAP values)
      </h3>
      <p style={{ fontSize: "0.82rem", color: "var(--muted)",
                  marginBottom: "1rem" }}>
        Positive values push prediction toward PD,
        negative values push away from PD.
      </p>
      <ResponsiveContainer width="100%" height={allFeatures.length * 28 + 40}>
        <BarChart data={allFeatures} layout="vertical"
                  margin={{ left: 20, right: 20 }}>
          <XAxis type="number" tickFormatter={v => v.toFixed(2)}
                 style={{ fontSize: "0.78rem" }} />
          <YAxis type="category" dataKey="name" width={180}
                 style={{ fontSize: "0.78rem" }} tick={{ fill: "var(--muted)" }} />
          <Tooltip formatter={(v: number) => v.toFixed(4)} />
          <ReferenceLine x={0} stroke="var(--border)" />
          <Bar dataKey="value" radius={[0, 4, 4, 0]}>
            {allFeatures.map((entry, i) => (
              <Cell key={i}
                    fill={entry.value >= 0 ? "#c93c3c" : "#2a7a4b"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}