import { useState } from "react";
import CgpaCard from "./CgpaCard.jsx";
import MarksCard from "./MarksCard.jsx";
import PerformanceChart from "./PerformanceChart.jsx";
import Segmented from "./Segmented.jsx";

function SessionMarks({ subjects, empty }) {
  if (!subjects?.length) return <p className="card p-6 text-center text-[15px] leading-snug text-ink-soft">{empty}</p>;
  return (
    <>
      <PerformanceChart sessionData={subjects} />
      {subjects.map((subject, i) => <MarksCard key={i} subject={subject} />)}
    </>
  );
}

/** This semester's marks in one section; official results and earlier marks in the other. */
export default function MarksSections({ marks, results, Results }) {
  const sessions = marks?.sessions ?? [];
  const current = sessions.find((s) => s.isCurrent);
  const earlier = sessions.filter((s) => s !== current).sort((a, b) => Number(b.value) - Number(a.value));
  const currentMarks = marks?.data?.[current?.value];

  const [section, setSection] = useState(() => (currentMarks?.length ? "current" : "past"));
  const [picked, setPicked] = useState("results");
  const past = earlier.find((s) => s.value === picked);
  const chips = [["results", "Results"], ...earlier.map((s, i) => [s.value, i === 0 ? "Previous marks" : `Session ${s.value}`])];

  return (
    <>
      <Segmented options={[["current", "Current marks"], ["past", "Previous & results"]]} value={section} onChange={setSection} />

      {section === "current" ? (
        <div key="current" className="animate-fade-up flex flex-col gap-3">
          <SessionMarks subjects={currentMarks} empty="No marks for this semester yet. They'll show here after your first test is marked." />
        </div>
      ) : (
        <div key="past" className="animate-fade-up flex flex-col gap-3">
          {chips.length > 1 && (
            <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
              {chips.map(([id, label]) => {
                const on = id === (past ? picked : "results");
                return (
                  <button key={id} onClick={() => setPicked(id)} aria-pressed={on} className={`press h-11 shrink-0 whitespace-nowrap rounded-full px-5 text-[15px] font-semibold transition-colors ${on ? "bg-ink text-white" : "bg-white text-ink"}`}>
                    {label}
                  </button>
                );
              })}
            </div>
          )}

          {past ? (
            <SessionMarks key={past.value} subjects={marks.data?.[past.value]} empty="The university has no marks for this session." />
          ) : results?.semesters?.length > 0 ? (
            <Results results={results} />
          ) : (
            <>
              <section className="card p-5">
                <h3 className="text-[17px] font-semibold text-ink">Your results haven't loaded yet</h3>
                <p className="mt-1 text-[15px] leading-snug text-ink-soft">Tap Update to get your CGPA, SGPA and grades from the university.</p>
              </section>
              <CgpaCard />
            </>
          )}
        </div>
      )}
    </>
  );
}
