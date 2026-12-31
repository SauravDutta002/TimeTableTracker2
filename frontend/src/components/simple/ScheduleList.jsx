import { PERIODS } from "../../data/timetable.js";
import ClassProgress from "../ClassProgress.jsx";
import { countdownLabel, minutesToLabel, timeToMinutes, getSubjectName } from "../../utils/schedule.js";

export default function ScheduleList({ person, day, isToday, nowMin, nowSec }) {
  const slots = person.schedule[day] ?? [];
  const lastClass = slots.reduce((last, s, i) => (s && s.type !== "free" ? i : last), -1);

  if (lastClass < 0) return <p className="card p-6 text-center text-[15px] text-ink-soft">No college on {day}</p>;

  return (
    <ol className="card overflow-hidden px-5 py-1">
      {slots.map((slot, i) => {
        const start = timeToMinutes(PERIODS[i].start);
        const end = timeToMinutes(PERIODS[i].end);
        const isCurrent = isToday && nowMin >= start && nowMin < end;
        const isPast = isToday && nowMin >= end;
        const isFree = slot.type === "free";
        const details = [slot.faculty !== "Staff" && slot.faculty, slot.room.replace("Block-", "")].filter(Boolean).join(" · ");

        return (
          <li
            key={i}
            className={`flex gap-4 border-line py-3.5 [&:not(:first-child)]:border-t ${isCurrent ? "-mx-5 bg-accent-soft px-5" : ""} ${isPast ? "opacity-55" : ""}`}
          >
            <span className={`w-[68px] shrink-0 pt-0.5 text-[14px] tabular-nums ${isCurrent ? "font-semibold text-accent" : "text-ink-soft"}`}>{minutesToLabel(start)}</span>
            <div className="min-w-0 flex-1">
              <p className={`text-[16px] leading-snug ${isFree ? "text-ink-soft" : "font-semibold text-ink"}`}>{isFree ? "Free" : getSubjectName(slot.subject)}</p>
              {!isFree && <p className="mt-0.5 text-[14px] text-ink-soft">{details}</p>}
              {isCurrent && (
                <>
                  <ClassProgress done={(nowSec / 60 - start) / (end - start)} fill="#1F5EFF" track="rgb(31 94 255 / 0.18)" className="mt-2.5 h-2" />
                  <p className="mt-1.5 text-[14px] font-semibold tabular-nums text-accent">{countdownLabel(end * 60 - nowSec)} left</p>
                </>
              )}
            </div>
            {slot.type === "lab" && <span className="h-fit shrink-0 rounded-md bg-ink/[0.06] px-2 py-0.5 text-[13px] font-medium text-ink-soft">Lab</span>}
          </li>
        );
      })}
    </ol>
  );
}
