import { useState } from "react";
import GradeRadar from "../GradeRadar.jsx";

/** Official results from the portal: CGPA, SGPA per semester and every subject's grade. */
export default function ResultsCard({ results }) {
  const semesters = [...results.semesters].sort((a, b) => a.semester - b.semester);
  const [selected, setSelected] = useState(null);
  const current = semesters.find((s) => s.semester === selected) ?? semesters[semesters.length - 1];
  const credits = current.subjects.reduce((sum, s) => sum + (s.credits || 0), 0);

  return (
    <>
    <section className="card animate-fade-up overflow-hidden">
      <div className="p-5">
        <h3 className="text-[15px] text-ink-soft">CGPA</h3>
        <p className="text-[52px] font-bold leading-tight tracking-[-0.03em] tabular-nums text-ink">{results.cgpa?.toFixed(2) ?? "–"}</p>

        <div className="mt-4 flex h-36 items-end gap-2">
          {semesters.map((s, i) => {
            const active = s === current;
            return (
              <button
                key={s.semester}
                onClick={() => setSelected(s.semester)}
                aria-pressed={active}
                aria-label={`Semester ${s.semester}, SGPA ${s.sgpa ?? "not available"}`}
                className="press flex h-full max-w-16 flex-1 flex-col items-center justify-end gap-1"
              >
                <span className="text-[13px] font-semibold tabular-nums text-ink">{s.sgpa?.toFixed(2) ?? "–"}</span>
                <span
                  className={`bar-grow block w-full rounded-lg transition-colors ${active ? "bg-accent" : "bg-accent/20"}`}
                  style={{ height: `${(s.sgpa ?? 0) * 6.5}%`, animationDelay: `${i * 80}ms` }}
                />
                <span className={`text-[13px] text-ink ${active ? "font-semibold" : ""}`}>Sem {s.semester}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div key={current.semester} className="animate-fade-up border-t border-line">
        <div className="flex items-baseline justify-between px-5 pb-1 pt-4">
          <h4 className="text-[17px] font-semibold text-ink">Semester {current.semester}</h4>
          <span className="text-[14px] text-ink-soft">{current.subjects.length} subjects, {credits} credits</span>
        </div>
        <ul className="divide-y divide-line px-5 pb-2">
          {current.subjects.map((s) => (
            <li key={s.code} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-medium leading-snug text-ink">{s.name}</p>
                <p className="text-[13px] text-ink-soft">{s.code}, {s.credits} {s.credits === 1 ? "credit" : "credits"}</p>
              </div>
              <span
                className="flex h-9 min-w-11 items-center justify-center rounded-lg bg-accent-soft px-2 text-[15px] font-semibold text-accent"
              >
                {s.grade || "–"}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
    <GradeRadar semester={current} />
    </>
  );
}
