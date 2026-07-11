import React from "react";

/**
 * Analogue compass rose rendered as inline SVG.
 * Rotates to show current heading.
 */
export default function Compass({ heading }) {
  const DIRS = ["N", "E", "S", "W"];
  const ticks = Array.from({ length: 36 }, (_, i) => i * 10);

  return (
    <div style={{ flex: "1 1 85px", minWidth: 80, textAlign: "center" }}>
      <svg viewBox="0 0 100 108" style={{ width: "100%", maxWidth: 108, display: "block", margin: "0 auto" }}>
        <circle cx={50} cy={52} r={47} fill="#1c1812" stroke="#3a2c1e" strokeWidth={1.5} />
        <circle cx={50} cy={52} r={44} fill="#080706" stroke="#5a4030" strokeWidth={0.8} />

        {/* Rotating rose */}
        <g transform={`rotate(${-heading} 50 52)`}>
          {ticks.map((t) => {
            const a  = (t * Math.PI) / 180;
            const ri = t % 90 === 0 ? 28 : t % 30 === 0 ? 30 : 33;
            return (
              <line
                key={t}
                x1={50 + 37 * Math.sin(a)} y1={52 - 37 * Math.cos(a)}
                x2={50 + ri * Math.sin(a)} y2={52 - ri * Math.cos(a)}
                stroke={t % 90 === 0 ? "#c8a050" : "#3a2218"}
                strokeWidth={t % 90 === 0 ? 1.5 : 0.8}
              />
            );
          })}
          {DIRS.map((d, i) => {
            const a = (i * 90 * Math.PI) / 180;
            return (
              <text
                key={d}
                x={50 + 22 * Math.sin(a)}
                y={52 - 22 * Math.cos(a) + 3}
                textAnchor="middle"
                fill={d === "N" ? "#d4614a" : "#c8a050"}
                fontFamily="Courier New"
                fontSize={d === "N" ? 8 : 7}
                fontWeight={700}
              >{d}</text>
            );
          })}
        </g>

        {/* Fixed aircraft symbol */}
        <text x={50} y={55} textAnchor="middle" fill="#f0e2c0" fontSize={11}>✈</text>
        <text x={50} y={72} textAnchor="middle" fill="#f0e2c0" fontFamily="Courier New" fontSize={9} fontWeight={700}>
          {String(Math.round(heading)).padStart(3, "0")}°
        </text>
      </svg>
      <div style={{ color: "var(--dim)", fontSize: 9, letterSpacing: "0.1em", textTransform: "uppercase", marginTop: 2 }}>
        Heading
      </div>
    </div>
  );
}
