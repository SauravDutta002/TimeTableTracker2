import { useState } from "react";
import { PERIODS } from "../data/timetable.js";
import { dayBlocks, durationLabel, getSubjectName, isClass, minutesToLabel, timeToMinutes } from "../utils/schedule.js";
import { deep, onColor, subjectColor, subjectInitials, tint } from "../utils/colors.js";

const DAY_START = timeToMinutes(PERIODS[0].start);
const DAY_END = timeToMinutes(PERIODS[PERIODS.length - 1].end);
const at = (min) => ((min - DAY_START) / (DAY_END - DAY_START)) * 100;
const TICKS = [...PERIODS.filter((_, i) => i % 2 === 0).map((p) => timeToMinutes(p.start)), DAY_END];
const place = (b, gap = 2) => ({ left: `calc(${at(b.start)}% + ${gap / 2}px)`, width: `calc(${at(b.end) - at(b.start)}% - ${gap}px)` });
const shortDuration = (min) => (min < 60 ? `${min}m` : `${Math.floor(min / 60)}h${min % 60 ? ` ${min % 60}m` : ""}`);

/** Both people's day in subject colours, with the time they share marked across both. Tap a class for details. */
export default function DayTimeline({ people, day, blocks, nowMin }) {
  const [picked, setPicked] = useState(null); // "personId|start"
  const showNow = nowMin != null && nowMin >= DAY_START && nowMin <= DAY_END;
  const rows = people.map((person) => ({ person, blocks: dayBlocks(person.schedule[day] ?? []) }));
  // The parts of someone's free time that the other person doesn't share
  const alone = (b) => {
    const parts = [];
    let start = b.start;
    for (const s of blocks) {
      if (s.end <= b.start || s.start >= b.end) continue;
      if (s.start > start) parts.push({ start, end: s.start });
      start = Math.max(start, s.end);
    }
    if (start < b.end) parts.push({ start, end: b.end });
    return parts;
  };

  const row = rows.find((r) => picked?.startsWith(`${r.person.id}|`));
  const chosen = row?.blocks.find((b) => `${row.person.id}|${b.start}` === picked);

  return (
    <section className="card p-5">
      <h2 className="text-[19px] font-bold tracking-[-0.01em] text-ink">Your day together</h2>

      <div className="mt-4 flex gap-2.5">
        <div className="flex shrink-0 flex-col gap-2 py-1.5">
          {people.map((p, i) => (
            <span key={p.id} className="flex h-13 items-center">
              <span title={p.name} aria-label={p.name} className={`flex h-9 w-9 items-center justify-center rounded-full text-[15px] font-bold ${i === 0 ? "bg-accent text-white" : "bg-[#FFDDD3] text-[#7A2410]"}`}>{p.initials}</span>
            </span>
          ))}
        </div>

        <div className="min-w-0 flex-1">
          <div className="relative flex flex-col gap-2 py-1.5">
            {blocks.map((b, i) => (
              <div key={b.start} className="grow-in absolute inset-y-0 flex items-center justify-center rounded-2xl bg-[#C4F5D7] ring-2 ring-inset ring-[#7EE2A6]" style={{ ...place(b), animationDelay: `${300 + i * 90}ms` }}>
                <span className="text-center text-[12px] font-extrabold leading-tight tracking-[-0.02em] text-[#0B5A30] max-[360px]:text-[11px]">
                  {b.duration > 50 && <span className={`block ${b.duration <= 100 ? "max-[360px]:hidden" : ""}`}>Both free</span>}
                  {shortDuration(b.duration)}
                </span>
              </div>
            ))}

            {rows.map(({ person, blocks: own }) => (
              <div key={person.id} className="relative h-13">
                {own.map((b, i) => {
                  if (!isClass(b)) return alone(b).map((part) => <span key={part.start} className="absolute inset-y-0 rounded-xl border-2 border-dashed border-[#D5DCEC]" style={place(part)} />);
                  const color = subjectColor(b.subject);
                  const id = `${person.id}|${b.start}`;
                  const on = picked === id;
                  const live = showNow && nowMin >= b.start && nowMin < b.end;
                  const over = showNow && nowMin >= b.end;
                  return (
                    <button
                      key={b.start}
                      onClick={() => setPicked(on ? null : id)}
                      aria-pressed={on}
                      aria-label={`${person.name}, ${getSubjectName(b.subject)}, ${minutesToLabel(b.start)} to ${minutesToLabel(b.end)}`}
                      className="grow-in absolute inset-y-0"
                      style={{ ...place(b), animationDelay: `${i * 60}ms`, zIndex: on ? 1 : undefined }}
                    >
                      <span
                        className={`spring flex h-full items-center justify-center overflow-hidden rounded-xl font-extrabold tracking-[-0.03em] transition-all duration-300 ${b.end - b.start > 50 ? "text-[14px]" : "text-[12px] max-[360px]:text-[10px]"} ${on ? "scale-y-[1.14]" : ""}`}
                        style={{
                          background: color,
                          color: onColor(color),
                          opacity: on || live ? 1 : chosen ? 0.4 : over ? 0.5 : 1,
                          boxShadow: on ? `0 8px 18px color-mix(in srgb, ${color} 55%, transparent)` : undefined,
                        }}
                      >
                        {subjectInitials(getSubjectName(b.subject))}
                      </span>
                    </button>
                  );
                })}
              </div>
            ))}

            {showNow && (
              <div className="pointer-events-none absolute -bottom-1 -top-1 z-[2] w-[3px] -translate-x-1/2 rounded-full bg-ink ring-2 ring-white transition-[left] duration-1000" style={{ left: `${at(nowMin)}%` }}>
                <span className="absolute -top-1.5 left-1/2 h-3 w-3 -translate-x-1/2 rounded-full bg-ink ring-2 ring-white" />
              </div>
            )}
          </div>

          <div aria-hidden="true" className="relative mt-1.5 h-4">
            {TICKS.map((t, i) => (
              <span key={t} className={`absolute text-[12px] font-medium tabular-nums text-ink-soft ${i === 0 ? "" : i === TICKS.length - 1 ? "-translate-x-full" : "-translate-x-1/2"}`} style={{ left: `${at(t)}%` }}>
                {minutesToLabel(t).replace(/ [AP]M/, "")}
              </span>
            ))}
          </div>
        </div>
      </div>

      {chosen ? (
        <div key={picked} className="spring-in mt-4 flex items-center gap-3 rounded-2xl p-3" style={{ background: tint(subjectColor(chosen.subject), 18), color: deep(subjectColor(chosen.subject)) }}>
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl text-[15px] font-extrabold" style={{ background: subjectColor(chosen.subject), color: onColor(subjectColor(chosen.subject)) }}>
            {subjectInitials(getSubjectName(chosen.subject))}
          </span>
          <p className="min-w-0 text-[14px] font-medium leading-snug tabular-nums">
            <span className="block text-[16px] font-bold">{getSubjectName(chosen.subject)}</span>
            {minutesToLabel(chosen.start)} – {minutesToLabel(chosen.end)}
            <span className="block">{[row.person.name, chosen.room.replace("Block-", ""), chosen.faculty !== "Staff" && chosen.faculty].filter(Boolean).join(" · ")}</span>
          </p>
        </div>
      ) : (
        <p className="mt-3 text-[14px] text-ink-soft">Tap a class to see its details</p>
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
