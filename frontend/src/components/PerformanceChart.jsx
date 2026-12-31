import RadarChart from "./RadarChart.jsx";
import { GRADE_COLORS, GRADE_POINTS } from "../utils/colors.js";

const RINGS = [{ at: 0.25, label: "25%" }, { at: 0.5, label: "50%" }, { at: 0.75, label: "75%" }, { at: 1, label: "100%" }];

function toPoint({ name, marks }) {
  if (marks.length === 1 && marks[0].element.toLowerCase().includes("grade")) {
    const grade = marks[0].obtained.toUpperCase().trim();
    if (!(grade in GRADE_POINTS)) return null;
    return { name, value: GRADE_POINTS[grade] / 10, label: grade, color: GRADE_COLORS[grade] };
  }
  const scored = marks.map((m) => [parseFloat(m.obtained), parseFloat(m.total)]).filter(([got, max]) => !isNaN(got) && !isNaN(max));
  const max = scored.reduce((sum, m) => sum + m[1], 0);
  if (!max) return null; // Nothing marked yet, which isn't the same as zero
  const value = Math.min(1, Math.max(0, scored.reduce((sum, m) => sum + m[0], 0) / max));
  return { name, value, label: `${Math.round(value * 100)}%`, color: value < 0.5 ? "#E5484D" : value < 0.75 ? "#F5A300" : "#22B35E" };
}

/** Radar of the internal marks in one session. */
export default function PerformanceChart({ sessionData }) {
  return <RadarChart title="Marks by subject" points={sessionData.map(toPoint).filter(Boolean)} rings={RINGS} />;
}
