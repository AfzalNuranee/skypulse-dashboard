import React from "react";

export default function TabBar({ tabs, active, onSelect }) {
  return (
    <nav style={{ background: "var(--bg2)", borderBottom: "1px solid var(--bdr)", padding: "0 14px", display: "flex", flexShrink: 0 }}>
      {tabs.map((t) => (
        <button
          key={t}
          onClick={() => onSelect(t)}
          style={{
            padding: "8px 14px",
            cursor: "pointer",
            fontSize: 10,
            letterSpacing: "0.1em",
            textTransform: "uppercase",
            color: active === t ? "var(--gold)" : "var(--faint)",
            background: "none",
            border: "none",
            borderBottom: `2px solid ${active === t ? "var(--gold)" : "transparent"}`,
            fontFamily: "var(--font-mono)",
            transition: "color 0.15s",
          }}
        >
          {t}
        </button>
      ))}
    </nav>
  );
}
