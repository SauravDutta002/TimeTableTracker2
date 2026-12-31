import { useState } from "react";
import { deep, subjectInitials, tint } from "../utils/colors.js";

const CX = 170;
const CY = 158;
const R = 108;

/**
 * Radar of one value per subject.
 * points: [{ name, value (0 to 1), label, color }], rings: [{ at (0 to 1), label }]
 */
export default function RadarChart({ title, points, rings }) {
  const [picked, setPicked] = useState(null);
  // Two axes only make a line, so there is no shape to show
  if (points.length < 3) return null;

  const pos = (i, r) => {
    const angle = (i / points.length) * 2 * Math.PI - Math.PI / 2;
    return [CX + r * Math.cos(angle), CY + r * Math.sin(angle)];
  };
  const shape = (radius) => points.map((p, i) => pos(i, radius(p)).map((n) => n.toFixed(1)).join(",")).join(" ");
  const active = points[picked];

  return (
    <section className="card animate-fade-up px-3 pb-5 pt-5">
      <h3 className="px-2 text-[19px] font-bold tracking-[-0.01em] text-ink">{title}</h3>
      <svg viewBox="0 0 340 316" className="mx-auto mt-1 block w-full max-w-[380px] select-none" role="group" aria-label={title}>
        <defs>
          <radialGradient id="radar-fill" gradientUnits="userSpaceOnUse" cx={CX} cy={CY} r={R}>
            <stop offset="0%" stopColor="#8B5CF6" stopOpacity="0.15" />
            <stop offset="100%" stopColor="#8B5CF6" stopOpacity="0.5" />
          </radialGradient>
        </defs>
        {[...rings].sort((a, b) => b.at - a.at).map((ring, i) => (
          <polygon key={ring.at} points={shape(() => R * ring.at)} fill={i % 2 ? "#FFFFFF" : "#F4F1FE"} stroke="#DDD5FA" strokeWidth="1" />
        ))}
        {points.map((p, i) => {
          const [x, y] = pos(i, R);
          return <line key={i} x1={CX} y1={CY} x2={x} y2={y} stroke={picked === i ? p.color : "#DDD5FA"} strokeWidth={picked === i ? 2 : 1} />;
        })}

        <g className="radar-grow" style={{ transformOrigin: `${CX}px ${CY}px` }}>
          <polygon points={shape((p) => R * p.value)} fill="url(#radar-fill)" stroke="#6D42E0" strokeWidth="3" strokeLinejoin="round" />
        </g>
        {/* Between the first two axes, so they never cover a subject's point */}
        {rings.map((ring) => (
          <text key={ring.at} x={CX + R * ring.at * Math.cos(Math.PI / points.length) * Math.sin(Math.PI / points.length)} y={CY - R * ring.at * Math.cos(Math.PI / points.length) ** 2 + 4} textAnchor="middle" className="fill-[#4A2FBD] text-[11px] font-semibold" stroke="#fff" strokeWidth="3" paintOrder="stroke">{ring.label}</text>
        ))}

        {points.map((p, i) => {
          const [x, y] = pos(i, R * p.value);
          const [lx, ly] = pos(i, R + 25);
          const on = picked === i;
          const toggle = () => setPicked(on ? null : i);
          return (
            <g
              key={i}
              role="button"
              tabIndex={0}
              aria-pressed={on}
              aria-label={`${p.name}, ${p.label}`}
              onClick={toggle}
              onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), toggle())}
              className="cursor-pointer outline-none"
            >
              <circle cx={lx} cy={ly} r="22" fill={on ? tint(p.color, 25) : "transparent"} />
              <circle cx={x} cy={y} r={on ? 8 : 5.5} fill={p.color} stroke="#fff" strokeWidth="2.5" className="radar-dot" style={{ animationDelay: `${300 + i * 45}ms` }} />
              <text x={lx} y={ly - 2} textAnchor="middle" className="fill-ink text-[13px] font-bold">{subjectInitials(p.name)}</text>
              <text x={lx} y={ly + 13} textAnchor="middle" className="text-[13px] font-bold" fill={deep(p.color)}>{p.label}</text>
            </g>
          );
        })}
      </svg>
      {active ? (
        <p key={picked} className="spring-in mx-2 mt-2 flex items-center justify-between gap-3 rounded-2xl px-4 py-3 text-[15px] font-bold leading-snug" style={{ background: tint(active.color, 20), color: deep(active.color) }}>
          <span>{active.name}</span>
          <span className="text-[18px] font-extrabold">{active.label}</span>
        </p>
      ) : (
        <p className="mt-2 text-center text-[14px] text-ink-soft">Tap a subject to see its full name</p>
      )}
    </section>
  );
}
