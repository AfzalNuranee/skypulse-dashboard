import React from "react";

/**
 * Analog cockpit gauge rendered as inline SVG.
 * Props: label, value, min, max, unit, color
 */
export default function Gauge({ label, value, min, max, unit, color = "#c8a050" }) {
  const pct = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const ang  = -135 + pct * 270;
  const R = 38, CX = 50, CY = 52;

  function rad(a) { return a * (Math.PI / 180); }
  function ax(a)  { return CX + R * Math.cos(rad(a - 90)); }
  function ay(a)  { return CY + R * Math.sin(rad(a - 90)); }

  const largeArc = pct > 0.5 ? 1 : 0;

  const ticks = Array.from({ length: 11 }, (_, i) => {
    const a   = -135 + i * 27;
    const ri  = i % 2 === 0 ? 28 : 31;
    const maj = i % 2 === 0;
    return {
      x1: CX + ri * Math.cos(rad(a - 90)),
      y1: CY + ri * Math.sin(rad(a - 90)),
      x2: CX + 35 * Math.cos(rad(a - 90)),
      y2: CY + 35 * Math.sin(rad(a - 90)),
      maj,
    };
  });

  return (
    <div style={{ flex: "1 1 85px", minWidth: 80, textAlign: "center" }}>
      <svg viewBox="0 0 100 108" style={{ width: "100%", maxWidth: 108, display: "block", margin: "0 auto" }}>
        <circle cx={CX} cy={CY} r={47} fill="#1c1812" stroke="#3a2c1e" strokeWidth={1.5} />
        <circle cx={CX} cy={CY} r={44} fill="#080706" stroke="#5a4030" strokeWidth={0.8} />

        {/* Track */}
        <path
          d={`M ${ax(-135)} ${ay(-135)} A ${R} ${R} 0 1 1 ${ax(135)} ${ay(135)}`}
          fill="none" stroke="#252015" strokeWidth={6} strokeLinecap="round"
        />
        {/* Fill */}
        <path
          d={`M ${ax(-135)} ${ay(-135)} A ${R} ${R} 0 ${largeArc} 1 ${ax(ang)} ${ay(ang)}`}
          fill="none" stroke={color} strokeWidth={6} strokeLinecap="round"
        />

        {ticks.map((t, i) => (
          <line key={i} x1={t.x1} y1={t.y1} x2={t.x2} y2={t.y2}
            stroke={t.maj ? "#5a4030" : "#3a2218"}
            strokeWidth={t.maj ? 1.5 : 0.8}
          />
        ))}

        {/* Needle */}
        <g transform={`rotate(${ang - 90} ${CX} ${CY})`}>
          <line x1={CX} y1={CY + 4} x2={CX} y2={CY - 34}
            stroke="#e8c870" strokeWidth={1.5} strokeLinecap="round" />
          <circle cx={CX} cy={CY} r={3} fill="#c8a050" />
        </g>

        <text x={CX} y={CY + 18} textAnchor="middle" fill="#f0e2c0"
          fontFamily="Courier New" fontSize={9} fontWeight={700}>
          {Math.round(value).toLocaleString()}
        </text>
        <text x={CX} y={CY + 27} textAnchor="middle" fill="#8a7060"
          fontFamily="Courier New" fontSize={6}>{unit}</text>
      </svg>
      <div style={{ color: "var(--dim)", fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", marginTop: 2 }}>
        {label}
      </div>
    </div>
  );
}
