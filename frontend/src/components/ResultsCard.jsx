import { useState } from "react";

const BAR_COLORS = ["#F0503F", "#FFD23F", "#5DB262", "#3E8FD0", "#9474E8", "#F07AA8", "#E8843C", "#1FA7A0"];
const GRADE_COLORS = { O: "#FFD23F", "A+": "#9CDD86", A: "#BFEBAF", "B+": "#A9DDF6", B: "#CFEBFA", "C+": "#FFD9A8", C: "#FFE7C7", P: "#FFE7C7" };

/** Official results from the portal: CGPA, SGPA per semester and every subject's grade. */
export default function ResultsCard({ results }) {
  const semesters = [...results.semesters].sort((a, b) => a.semester - b.semester);
  const [selected, setSelected] = useState(null);
  const current = semesters.find((s) => s.semester === selected) ?? semesters[semesters.length - 1];
  const credits = current.subjects.reduce((sum, s) => sum + (s.credits || 0), 0);

  return (
    <section className="comic-card animate-fade-up overflow-hidden">
      <div className="p-5">
        <h3 className="text-[15px] font-semibold text-emerald-950/75">CGPA</h3>
        <p className="font-serif text-[60px] leading-none text-emerald-950">{results.cgpa?.toFixed(2) ?? "–"}</p>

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
                <span className="text-[13px] font-bold tabular-nums text-emerald-950">{s.sgpa?.toFixed(2) ?? "–"}</span>
                <span
                  className={`bar-grow block w-full rounded-t-md border-[1.5px] border-b-0 border-emerald-950 transition-opacity ${active ? "" : "opacity-45"}`}
                  style={{ height: `${(s.sgpa ?? 0) * 6.5}%`, animationDelay: `${i * 80}ms`, backgroundColor: BAR_COLORS[i % BAR_COLORS.length] }}
                />
                <span className={`text-[12px] text-emerald-950 ${active ? "font-extrabold underline underline-offset-4" : "font-semibold"}`}>Sem {s.semester}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div key={current.semester} className="animate-fade-up border-t-[1.5px] border-emerald-950">
        <div className="flex items-baseline justify-between bg-[#FFF3C9] px-5 py-2.5">
          <h4 className="font-serif text-xl text-emerald-950">Semester {current.semester}</h4>
          <span className="text-[13px] font-semibold text-emerald-950/75">{current.subjects.length} subjects, {credits} credits</span>
        </div>
        <ul className="divide-y divide-emerald-950/15">
          {current.subjects.map((s) => (
            <li key={s.code} className="flex items-center gap-3 px-5 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="text-[14px] font-semibold leading-snug text-emerald-950">{s.name}</p>
                <p className="text-[12px] text-emerald-950/70">{s.code}, {s.credits} {s.credits === 1 ? "credit" : "credits"}</p>
              </div>
              <span
                className="flex h-9 min-w-9 items-center justify-center rounded-md border-[1.5px] border-emerald-950 px-1.5 text-[15px] font-extrabold text-emerald-950"
                style={{ backgroundColor: GRADE_COLORS[s.grade] ?? "#FFB9A6" }}
              >
                {s.grade || "–"}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
