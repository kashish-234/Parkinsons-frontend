export default function LoadingSpinner({ label = "Loading..." }: {
  label?: string;
}) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "0.75rem",
                  color: "var(--muted)", padding: "2rem 0" }}>
      <div style={{
        width:        20,
        height:       20,
        border:       "2px solid var(--border)",
        borderTop:    "2px solid var(--accent)",
        borderRadius: "50%",
        animation:    "spin 0.8s linear infinite",
      }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <span>{label}</span>
    </div>
  );
}