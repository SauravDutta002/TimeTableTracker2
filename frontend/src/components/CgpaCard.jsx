import { useEffect, useState } from "react";
import { HiOutlinePlus, HiXMark } from "react-icons/hi2";

const KEY = "cgpa_semesters";
const BAR_COLORS = ["#F0503F", "#FFD23F", "#5DB262", "#3E8FD0", "#9474E8", "#F07AA8", "#E8843C", "#1FA7A0"];

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(saved) && saved.length) return saved;
  } catch {
    // Fall through to an empty first semester
  }
  return [{ sgpa: "", credits: "" }];
}

const validSgpa = (s) => s.sgpa !== "" && Number(s.sgpa) >= 0 && Number(s.sgpa) <= 10;

/** Credit-weighted when every counted semester has credits, otherwise a plain average. */
export function computeCgpa(semesters) {
  const done = semesters.filter(validSgpa);
  if (!done.length) return null;
  const weighted = done.every((s) => Number(s.credits) > 0);
  const weight = (s) => (weighted ? Number(s.credits) : 1);
  const total = done.reduce((sum, s) => sum + weight(s), 0);
  return { value: done.reduce((sum, s) => sum + Number(s.sgpa) * weight(s), 0) / total, weighted };
}

export default function CgpaCard() {
  const [semesters, setSemesters] = useState(load);
  const [editing, setEditing] = useState(() => !load().some(validSgpa));
  const cgpa = computeCgpa(semesters);

  useEffect(() => localStorage.setItem(KEY, JSON.stringify(semesters)), [semesters]);

  const update = (i, patch) => setSemesters(semesters.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  const inputClass = "w-full min-w-0 rounded-xl bg-emerald-900/5 px-3 py-2 text-sm font-semibold text-emerald-950 outline-none focus:ring-2 focus:ring-[#3E9BCB]";

  return (
    <section className="comic-card animate-fade-up p-5">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="text-[13px] font-semibold text-emerald-950/70">CGPA</h3>
          <p className="font-serif text-[54px] leading-none text-emerald-950 tabular-nums">
            {cgpa ? cgpa.value.toFixed(2) : "–"}
          </p>
          <p className="mt-1 text-[12px] text-emerald-950/60">
            {!cgpa ? "Add your SGPA for each semester" : cgpa.weighted ? "Weighted by credits" : "Simple average. Add credits for the exact value"}
          </p>
        </div>
        <button onClick={() => setEditing(!editing)} className="press rounded-full bg-emerald-950 px-4 py-2 text-xs font-bold text-white">
          {editing ? "Done" : "Edit"}
        </button>
      </div>

      {editing ? (
        <div className="mt-4 flex flex-col gap-2">
          {semesters.map((s, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="w-12 shrink-0 text-xs font-bold text-emerald-950/70">Sem {i + 1}</span>
              <input type="number" inputMode="decimal" min="0" max="10" step="0.01" placeholder="SGPA" aria-label={`Semester ${i + 1} SGPA`}
                value={s.sgpa} onChange={(e) => update(i, { sgpa: e.target.value })}
                className={`${inputClass} ${s.sgpa !== "" && !validSgpa(s) ? "ring-2 ring-rose-500" : ""}`} />
              <input type="number" inputMode="decimal" min="0" placeholder="Credits" aria-label={`Semester ${i + 1} credits`}
                value={s.credits} onChange={(e) => update(i, { credits: e.target.value })} className={inputClass} />
              <button aria-label={`Remove semester ${i + 1}`} disabled={semesters.length === 1}
                onClick={() => setSemesters(semesters.filter((_, j) => j !== i))} className="press p-1 text-emerald-950/50 disabled:opacity-20">
                <HiXMark className="h-4 w-4" />
              </button>
            </div>
          ))}
          <button onClick={() => setSemesters([...semesters, { sgpa: "", credits: "" }])}
            className="press mt-1 flex items-center justify-center gap-1 rounded-xl border-2 border-dashed border-emerald-950/20 py-2 text-xs font-bold text-emerald-950/70">
            <HiOutlinePlus className="h-4 w-4" /> Add semester
          </button>
        </div>
      ) : (
        <div className="mt-5 flex h-28 items-end gap-2">
          {semesters.map((s, i) => (
            <div key={i} className="flex h-full max-w-14 flex-1 flex-col items-center justify-end gap-1">
              <span className="text-[11px] font-bold tabular-nums text-emerald-950">{validSgpa(s) ? Number(s.sgpa).toFixed(1) : "–"}</span>
              <div className="bar-grow w-full border-[1.5px] border-b-0 border-emerald-950 "
                style={{ height: `${validSgpa(s) ? Number(s.sgpa) * 6.5 : 2}%`, animationDelay: `${i * 80}ms`, backgroundColor: BAR_COLORS[i % BAR_COLORS.length] }} />
              <span className="text-[10px] font-semibold text-emerald-950/60">Sem {i + 1}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
