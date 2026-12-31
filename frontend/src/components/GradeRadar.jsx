import RadarChart from "./RadarChart.jsx";
import { GRADE_COLORS, GRADE_POINTS } from "../utils/colors.js";

const RINGS = [["C", 0.5], ["B", 0.7], ["A+", 1]].map(([label, at]) => ({ label, at }));

/** Radar of every graded subject in one semester. */
export default function GradeRadar({ semester }) {
  const graded = semester.subjects
    .filter((s) => s.grade in GRADE_POINTS)
    .map((s) => ({ name: s.name, value: GRADE_POINTS[s.grade] / 10, label: s.grade, color: GRADE_COLORS[s.grade] }));

  return <RadarChart key={semester.semester} title={`Semester ${semester.semester} grades`} points={graded} rings={RINGS} />;
}
