import { useState } from "react";
import RadarChart from "./RadarChart.jsx";
import { deep, GRADE_COLORS, GRADE_POINTS, tint } from "../utils/colors.js";

const RINGS = [["C", 0.5], ["B", 0.7], ["A+", 1]].map(([label, at]) => ({ label, at }));

/** Official results from the portal: CGPA, SGPA per semester and every subject's grade. */
export default function ResultsCard({ results }) {
  const semesters = [...results.semesters].sort((a, b) => a.semester - b.semester);
  const [selected, setSelected] = useState(null);
  const current = semesters.find((s) => s.semester === selected) ?? semesters[semesters.length - 1];
  const credits = current.subjects.reduce((sum, s) => sum + (s.credits || 0), 0);

  const graded = current.subjects
    .filter((s) => s.grade in GRADE_POINTS)
    .map((s) => ({ name: s.name, value: GRADE_POINTS[s.grade] / 10, label: s.grade, color: GRADE_COLORS[s.grade] }));

  return (
    <>
      <section className="spring-in rounded-[24px] bg-[#4A2FBD] p-5 text-white">
        <h3 className="text-[15px] font-semibold">CGPA</h3>
        <p className="text-[60px] font-extrabold leading-none tracking-[-0.04em] tabular-nums">{results.cgpa?.toFixed(2) ?? "–"}</p>

        <div className="mt-5 flex h-40 items-end gap-2.5">
          {semesters.map((s, i) => {
            const active = s === current;
            return (
              <button
                key={s.semester}
                onClick={() => setSelected(s.semester)}
                aria-pressed={active}
                aria-label={`Semester ${s.semester}, SGPA ${s.sgpa ?? "not available"}`}
                className="press flex h-full max-w-20 flex-1 flex-col items-center justify-end gap-1.5"
              >
                <span className="text-[14px] font-bold tabular-nums">{s.sgpa?.toFixed(2) ?? "–"}</span>
                <span
                  className={`bar-grow block w-full rounded-xl transition-colors duration-300 ${active ? "bg-[#FFD84D]" : "bg-white/25"}`}
                  style={{ height: `${(s.sgpa ?? 0) * 6.5}%`, animationDelay: `${i * 80}ms` }}
                />
                <span className={`text-[14px] ${active ? "font-bold" : "font-medium"}`}>Sem {s.semester}</span>
              </button>
            );
          })}
        </div>
      </section>

      <RadarChart key={`radar${current.semester}`} title={`Semester ${current.semester} grades`} points={graded} rings={RINGS} />

      <section key={current.semester} className="card animate-fade-up">
        <div className="flex items-baseline justify-between px-5 pb-1 pt-5">
          <h4 className="text-[19px] font-bold tracking-[-0.01em] text-ink">Semester {current.semester}</h4>
          <span className="text-[14px] text-ink-soft">{current.subjects.length} subjects, {credits} credits</span>
        </div>
        <ul className="divide-y divide-line px-5 pb-2">
          {current.subjects.map((s, i) => {
            const color = GRADE_COLORS[s.grade] ?? "#5D6472";
            return (
              <li key={s.code} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-semibold leading-snug text-ink">{s.name}</p>
                  <p className="text-[14px] text-ink-soft">{s.code}, {s.credits} {s.credits === 1 ? "credit" : "credits"}</p>
                </div>
                <span
                  className="spring-in flex h-10 min-w-12 items-center justify-center rounded-xl px-2 text-[16px] font-extrabold"
                  style={{ background: tint(color, 20), color: deep(color), animationDelay: `${i * 40}ms` }}
                >
                  {s.grade || "–"}
                </span>
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
