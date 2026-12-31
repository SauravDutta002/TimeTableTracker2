import { useState } from "react";
import { PERIODS } from "../data/timetable.js";
import { durationLabel, getSubjectName, minutesToLabel, timeToMinutes } from "../utils/schedule.js";
import { deep, subjectColor, tint } from "../utils/colors.js";

const DAY_START = timeToMinutes(PERIODS[0].start);
const DAY_END = timeToMinutes(PERIODS[PERIODS.length - 1].end);
const at = (min) => ((min - DAY_START) / (DAY_END - DAY_START)) * 100;

/** Both people's day in subject colours, with shared free time in green. Tap a class for details. */
export default function DayTimeline({ people, day, blocks, nowMin }) {
  const [picked, setPicked] = useState(null);
  const showNow = nowMin != null && nowMin >= DAY_START && nowMin <= DAY_END;
  const person = picked && people.find((p) => p.id === picked.id);
  const slot = person?.schedule[day]?.[picked.i];

  return (
    <section className="card p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-[19px] font-bold tracking-[-0.01em] text-ink">Your day together</h2>
        <span className="flex items-center gap-1.5 text-[14px] text-ink-soft">
          <span className="h-3 w-3 rounded-[4px] bg-[#8FE8B2]" /> Both free
        </span>
      </div>

      <div className="mt-4 flex gap-3">
        <div className="flex shrink-0 flex-col gap-2 py-2">
          {people.map((p) => (
            <span key={p.id} className="flex h-10 items-center text-[14px] font-semibold text-ink">{p.name}</span>
          ))}
        </div>
        <div className="relative flex flex-1 flex-col gap-2 py-2">
          {blocks.map((b) => (
            <div key={b.start} className="free-glow absolute inset-y-0 rounded-xl bg-[#A9F0C4]" style={{ left: `${at(b.start)}%`, width: `${at(b.end) - at(b.start)}%` }} />
          ))}
          {people.map((p) => (
            <div key={p.id} className="relative h-10">
              {PERIODS.map((period, i) => {
                const s = p.schedule[day]?.[i];
                if (!s || (s.type !== "class" && s.type !== "lab")) return null;
                const start = timeToMinutes(period.start);
                const active = slot && picked.id === p.id && picked.i === i;
                return (
                  <button
                    key={i}
                    onClick={() => setPicked(active ? null : { id: p.id, i })}
                    aria-pressed={!!active}
                    aria-label={`${p.name}, ${getSubjectName(s.subject)}, ${minutesToLabel(start)}`}
                    className="grow-in absolute inset-y-0"
                    style={{ left: `calc(${at(start)}% + 1px)`, width: `calc(${at(timeToMinutes(period.end)) - at(start)}% - 2px)`, animationDelay: `${i * 45}ms` }}
                  >
                    <span
                      className={`spring block h-full rounded-[10px] transition-transform duration-300 ${active ? "scale-y-[1.18]" : ""}`}
                      style={{ background: subjectColor(s.subject), boxShadow: active ? "0 0 0 2px #fff, 0 0 0 4px #14171F" : undefined }}
                    />
                  </button>
                );
              })}
            </div>
          ))}
          {showNow && (
            <div className="pointer-events-none absolute -inset-y-1 w-[3px] -translate-x-1/2 rounded-full bg-ink ring-2 ring-white" style={{ left: `${at(nowMin)}%` }} />
          )}
        </div>
      </div>

      {slot ? (
        <p key={`${picked.id}${picked.i}`} className="spring-in mt-4 rounded-2xl px-4 py-3 text-[15px] leading-snug" style={{ background: tint(subjectColor(slot.subject), 18), color: deep(subjectColor(slot.subject)) }}>
          <span className="block font-bold">{getSubjectName(slot.subject)}</span>
          {[person.name, minutesToLabel(timeToMinutes(PERIODS[picked.i].start)), slot.room.replace("Block-", "")].filter(Boolean).join(" · ")}
        </p>
      ) : (
        <p className="mt-3 text-[14px] text-ink-soft">Tap a colour to see the class</p>
      )}

      <ul className="mt-3 flex flex-col gap-2">
        {blocks.length === 0 && <li className="text-[15px] text-ink-soft">No shared free time</li>}
        {blocks.map((b) => (
          <li key={b.start} className="flex justify-between rounded-2xl bg-[#E3F9EB] px-4 py-3 text-[15px] tabular-nums text-[#0B4A28]">
            <span className="font-bold">{minutesToLabel(b.start)} – {minutesToLabel(b.end)}</span>
            <span className="font-medium">{durationLabel(b.duration)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
