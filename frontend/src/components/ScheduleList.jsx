import { useState } from "react";
import { DAYS, PERIODS } from "../data/timetable.js";
import { durationLabel, minutesToLabel, timeToMinutes, getSubjectName } from "../utils/schedule.js";
import { deep, onColor, subjectColor, subjectInitials, tint } from "../utils/colors.js";

const HOUR_HEIGHT = 84;
const px = (minutes) => (minutes / 60) * HOUR_HEIGHT;
/** The running class is in full colour, with the part already done in a second shade. */
function liveBackground(color, done) {
  const shade = onColor(color) === "#FFFFFF" ? `color-mix(in srgb, ${color} 78%, black)` : `color-mix(in srgb, ${color} 68%, white)`;
  return `linear-gradient(to bottom, ${shade} ${done}%, ${color} ${done}%)`;
}
const isClass = (slot) => slot?.type === "class" || slot?.type === "lab";
const shortTime = (minutes) => minutesToLabel(minutes).replace(/ [AP]M/, "");

/** Back-to-back periods of the same class become one block. Free time after the last class is dropped. */
function toBlocks(slots) {
  const blocks = [];
  slots.forEach((slot, i) => {
    if (!slot) return;
    const start = timeToMinutes(PERIODS[i].start);
    const end = timeToMinutes(PERIODS[i].end);
    const last = blocks[blocks.length - 1];
    if (last && last.end === start && ["type", "subject", "room", "faculty"].every((k) => last[k] === slot[k])) last.end = end;
    else blocks.push({ ...slot, start, end });
  });
  while (blocks.length && !isClass(blocks[blocks.length - 1])) blocks.pop();
  while (blocks.length && !isClass(blocks[0])) blocks.shift();
  return blocks;
}

function ViewSwitch({ view, onChange }) {
  return (
    <div className="relative flex rounded-full bg-white p-1">
      <span className="spring absolute inset-y-1 left-1 w-[54px] rounded-full bg-[#FFDDD3] transition-transform duration-500" style={{ transform: `translateX(${view === "week" ? 54 : 0}px)` }} />
      {["day", "week"].map((v) => (
        <button key={v} onClick={() => onChange(v)} aria-pressed={v === view} className={`relative h-9 w-[54px] text-[15px] font-semibold ${v === view ? "text-[#7A2410]" : "text-ink-soft"}`}>
          {v === "day" ? "Day" : "Week"}
        </button>
      ))}
    </div>
  );
}

function DayView({ blocks, nowMin }) {
  const dayStart = blocks[0].start;
  const dayEnd = blocks[blocks.length - 1].end;
  const showNow = nowMin != null && nowMin >= dayStart && nowMin < dayEnd;

  return (
    <ol className="relative" style={{ height: px(dayEnd - dayStart) + 10 }}>
      {blocks.map((b, i) => {
        const free = !isClass(b);
        const color = free ? "#22B35E" : subjectColor(b.subject);
        const live = nowMin != null && nowMin >= b.start && nowMin < b.end;
        const past = nowMin != null && nowMin >= b.end;
        const long = b.end - b.start > 50;
        const details = [b.room.replace("Block-", ""), b.faculty !== "Staff" && b.faculty].filter(Boolean).join(" · ");
        return (
          <li key={b.start} className="absolute inset-x-0 flex gap-3" style={{ top: px(b.start - dayStart), height: px(b.end - b.start) - 5 }}>
            <span className={`w-11 shrink-0 pt-1.5 text-right text-[14px] tabular-nums ${live ? "font-bold text-ink" : "font-medium text-ink-soft"}`}>{shortTime(b.start)}</span>
            <div
              className={`slide-in flex min-w-0 flex-1 gap-3 overflow-hidden rounded-[18px] px-4 ${free ? "items-center" : long ? "flex-col justify-between py-3.5" : "items-center"}`}
              style={{
                background: free ? "#E3F9EB" : live ? liveBackground(color, ((nowMin - b.start) / (b.end - b.start)) * 100) : tint(color, past ? 14 : 26),
                color: live && !free ? onColor(color) : deep(color),
                animationDelay: `${i * 60}ms`,
              }}
            >
              <div className={free ? "flex w-full justify-between text-[15px] font-semibold" : "min-w-0 flex-1"}>
                {free ? (
                  <><span>Free</span><span className="font-medium">{durationLabel(b.end - b.start)}</span></>
                ) : (
                  <>
                    <p className={`text-[17px] font-bold leading-tight tracking-[-0.01em] ${long ? "" : "truncate"}`}>{getSubjectName(b.subject)}</p>
                    <p className="mt-1 truncate text-[14px] font-medium">{details}</p>
                  </>
                )}
              </div>
              {!free && long && (
                <p className="flex justify-between text-[14px] font-semibold tabular-nums">
                  <span>{b.type === "lab" ? "Lab" : "Class"}<span className="max-[360px]:hidden">, {durationLabel(b.end - b.start)}</span></span>
                  <span>Until {minutesToLabel(b.end)}</span>
                </p>
              )}
            </div>
          </li>
        );
      })}
      {showNow && (
        <li aria-label={`Now, ${minutesToLabel(nowMin)}`} className="pointer-events-none absolute left-[50px] flex items-center" style={{ top: px(nowMin - dayStart) }}>
          <span className="h-3 w-3 -translate-y-1/2 rounded-full bg-ink ring-2 ring-white" />
        </li>
      )}
    </ol>
  );
}

function WeekView({ person, day, today, nowMin, onSelectDay }) {
  const [picked, setPicked] = useState(null);
  const slot = picked && person.schedule[picked.day]?.[picked.i];

  return (
    <div className="card p-3">
      <div className="grid gap-1" style={{ gridTemplateColumns: `40px repeat(${DAYS.length}, minmax(0, 1fr))` }}>
        <span />
        {DAYS.map((d) => (
          <button key={d} onClick={() => onSelectDay(d)} aria-label={`Open ${d}`} className={`h-9 rounded-xl text-[14px] font-bold ${d === today ? "bg-accent text-white" : d === day ? "bg-accent-soft text-accent" : "text-ink"}`}>{d}</button>
        ))}
        {PERIODS.map((period, i) => {
          const start = timeToMinutes(period.start);
          return [
            <span key={period.start} className="pr-1 pt-1 text-right text-[12px] font-medium tabular-nums text-ink-soft">{shortTime(start)}</span>,
            ...DAYS.map((d, col) => {
              const s = person.schedule[d]?.[i];
              if (!isClass(s)) return <span key={d} className="h-12 rounded-[10px] bg-[#F1F5FD]" />;
              const color = subjectColor(s.subject);
              const active = picked?.day === d && picked.i === i;
              const live = d === today && nowMin >= start && nowMin < timeToMinutes(period.end);
              return (
                <button
                  key={d}
                  onClick={() => setPicked(active ? null : { day: d, i })}
                  aria-pressed={active}
                  aria-label={`${d} ${minutesToLabel(start)}, ${getSubjectName(s.subject)}`}
                  className="spring-in press h-12 rounded-[10px] text-[13px] font-extrabold"
                  style={{
                    background: active || live ? color : tint(color, 38),
                    color: active || live ? onColor(color) : deep(color),
                    animationDelay: `${(i + col) * 28}ms`,
                  }}
                >
                  {subjectInitials(getSubjectName(s.subject))}
                </button>
              );
            }),
          ];
        })}
      </div>
      {slot ? (
        <p key={`${picked.day}${picked.i}`} className="spring-in mt-3 rounded-2xl px-4 py-3 text-[15px] leading-snug" style={{ background: tint(subjectColor(slot.subject), 22), color: deep(subjectColor(slot.subject)) }}>
          <span className="block font-bold">{getSubjectName(slot.subject)}</span>
          {[`${picked.day} ${minutesToLabel(timeToMinutes(PERIODS[picked.i].start))}`, slot.room.replace("Block-", ""), slot.faculty !== "Staff" && slot.faculty].filter(Boolean).join(" · ")}
        </p>
      ) : (
        <p className="px-2 pb-1 pt-3 text-[14px] text-ink-soft">Tap a class for its room and teacher</p>
      )}
    </div>
  );
}

export default function ScheduleList({ person, day, today, nowMin, onSelectDay, toggle }) {
  const [view, setView] = useState("day");
  const blocks = toBlocks(person.schedule[day] ?? []);
  const classes = blocks.filter(isClass);
  const isToday = day === today;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {toggle}
        <ViewSwitch view={view} onChange={setView} />
      </div>

      {view === "week" ? (
        <WeekView key={person.id} person={person} day={day} today={today} nowMin={nowMin} onSelectDay={(d) => { onSelectDay(d); setView("day"); }} />
      ) : classes.length === 0 ? (
        <p className="card p-6 text-center text-[15px] text-ink-soft">No college on {day}</p>
      ) : (
        <div key={`${person.id}${day}`}>
          <div className="flex items-end justify-between px-1 pb-4 pt-2">
            <h3 className="text-[26px] font-extrabold leading-none tracking-[-0.025em] text-ink">
              {classes.length} {classes.length === 1 ? "class" : "classes"}
            </h3>
            <p className="text-[15px] font-medium tabular-nums text-ink-soft">{minutesToLabel(blocks[0].start)} – {minutesToLabel(blocks[blocks.length - 1].end)}</p>
          </div>
          <DayView blocks={blocks} nowMin={isToday ? nowMin : null} />
        </div>
      )}
    </>
  );
}
