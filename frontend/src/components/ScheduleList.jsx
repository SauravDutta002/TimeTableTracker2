import { useState } from "react";
import { DAYS, PERIODS } from "../data/timetable.js";
import ClassProgress from "./ClassProgress.jsx";
import { countdownLabel, dayBlocks, durationLabel, isClass, minutesToLabel, timeToMinutes, getSubjectName } from "../utils/schedule.js";
import { deep, onColor, subjectColor, subjectInitials, tint } from "../utils/colors.js";

const HOUR_HEIGHT = 84;
const px = (minutes) => (minutes / 60) * HOUR_HEIGHT;
const shortTime = (minutes) => minutesToLabel(minutes).replace(/ [AP]M/, "");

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

function DayView({ blocks, nowSec }) {
  const nowMin = nowSec == null ? null : nowSec / 60;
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
        const bar = free ? { fill: "#0F7A43", track: "rgb(11 74 40 / 0.16)" } : { track: onColor(color) === "#FFFFFF" ? "rgb(255 255 255 / 0.3)" : "rgb(0 0 0 / 0.22)" };
        const details = [b.room.replace("Block-", ""), b.faculty !== "Staff" && b.faculty].filter(Boolean).join(" · ");
        return (
          <li key={b.start} className="absolute inset-x-0 flex gap-3" style={{ top: px(b.start - dayStart), height: px(b.end - b.start) - 5 }}>
            <span className={`w-11 shrink-0 pt-1.5 text-right text-[14px] tabular-nums ${live ? "font-bold text-ink" : "font-medium text-ink-soft"}`}>{shortTime(b.start)}</span>
            <div
              className={`slide-in relative flex min-w-0 flex-1 gap-3 overflow-hidden rounded-[18px] px-4 ${long ? "flex-col justify-between py-3.5" : live ? "items-start pt-2" : "items-center"}`}
              style={{
                background: free ? (live ? "#BDF3D1" : "#E3F9EB") : live ? color : tint(color, past ? 14 : 26),
                color: live && !free ? onColor(color) : deep(color),
                animationDelay: `${i * 60}ms`,
              }}
            >
              <div className={free ? "flex w-full justify-between text-[16px] font-semibold" : "min-w-0 flex-1"}>
                {free ? (
                  <><span>Free</span>{!long && <span className="text-[15px] font-medium">{live ? `${countdownLabel(b.end * 60 - nowSec)} left` : durationLabel(b.end - b.start)}</span>}</>
                ) : (
                  <>
                    <p className={`text-[17px] font-bold leading-tight tracking-[-0.01em] ${long ? "" : "truncate"}`}>{getSubjectName(b.subject)}</p>
                    <p className={`flex justify-between gap-3 text-[14px] font-medium ${live && !long ? "" : "mt-1"}`}>
                      <span className="truncate">{details}</span>
                      {live && !long && <span className="shrink-0 font-semibold tabular-nums">{countdownLabel(b.end * 60 - nowSec)} left</span>}
                    </p>
                  </>
                )}
              </div>
              {long && (
                <div>
                  {live && <ClassProgress done={(nowMin - b.start) / (b.end - b.start)} {...bar} className="mb-2.5 h-3" />}
                  <p className="flex justify-between gap-2 text-[14px] font-semibold tabular-nums">
                    {live ? (
                      <span>{countdownLabel(b.end * 60 - nowSec)} left</span>
                    ) : free ? (
                      <span>{durationLabel(b.end - b.start)}</span>
                    ) : (
                      <span>{b.type === "lab" ? "Lab" : "Class"}<span className="max-[360px]:hidden">, {durationLabel(b.end - b.start)}</span></span>
                    )}
                    <span>Until {minutesToLabel(b.end)}</span>
                  </p>
                </div>
              )}
              {live && !long && <ClassProgress done={(nowMin - b.start) / (b.end - b.start)} {...bar} className="absolute inset-x-4 bottom-2 h-2" />}
            </div>
          </li>
        );
      })}
      {showNow && (
        <li aria-label={`Now, ${minutesToLabel(Math.floor(nowMin))}`} className="pointer-events-none absolute left-[50px] flex items-center" style={{ top: px(nowMin - dayStart) }}>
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

export default function ScheduleList({ person, day, today, nowMin, nowSec, onSelectDay, toggle }) {
  const [view, setView] = useState("day");
  const blocks = dayBlocks(person.schedule[day] ?? []);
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
            <p className="text-[15px] font-medium tabular-nums text-ink-soft">{minutesToLabel(classes[0].start)} – {minutesToLabel(classes[classes.length - 1].end)}</p>
          </div>
          <DayView blocks={blocks} nowSec={isToday ? nowSec : null} />
        </div>
      )}
    </>
  );
}
