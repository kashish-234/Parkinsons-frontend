import { ReportResponse } from "@/lib/api";

const SECTIONS: {
  key:   keyof ReportResponse["report_sections"];
  label: string;
  accent?: string;
}[] = [
  { key: "summary",               label: "Summary"                  },
  { key: "risk_interpretation",   label: "Risk interpretation"      },
  { key: "biomarker_findings",    label: "Biomarker findings"       },
  { key: "uncertainty_analysis",  label: "Uncertainty analysis",
    accent: "var(--warning)" },
  { key: "similar_cases_context", label: "Similar case context"     },
  { key: "recommendations",       label: "Recommendations",
    accent: "var(--accent)"  },
  { key: "caveats",               label: "Limitations and caveats",
    accent: "var(--muted)"   },
];

interface Props { report: ReportResponse; }

export default function ReportViewer({ report }: Props) {
  return (
    <div>
      {report.n_similar_cases_used > 0 && (
        <p style={{ fontSize: "0.85rem", color: "var(--muted)",
                    marginBottom: "1.5rem" }}>
          Generated using {report.n_similar_cases_used} similar cases
          from the patient database · {report.llm_model}
        </p>
      )}

      {SECTIONS.map(({ key, label, accent }) => {
        const content = report.report_sections[key];
        if (!content) return null;
        return (
          <div key={key} style={{
            marginBottom:  "1.75rem",
            paddingLeft:   "1rem",
            borderLeft:    `3px solid ${accent ?? "var(--border)"}`,
          }}>
            <h3 style={{ fontSize: "0.95rem", fontWeight: 500,
                         marginBottom: "0.4rem",
                         color: accent ?? "var(--text)" }}>
              {label}
            </h3>
            {content.split("\n\n").map((para, i) => (
              <p key={i} style={{ margin: "0 0 0.5rem",
                                  fontSize: "0.92rem",
                                  color: "var(--text)" }}>
                {para}
              </p>
            ))}
          </div>
        );
      })}
    </div>
  );
}